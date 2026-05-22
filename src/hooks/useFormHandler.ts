/**
 * @deprecated Use React Hook Form (`useForm` from 'react-hook-form') with Zod schema validation instead.
 * See SavePayout, SaveCashDeposit, SaveReceipt for migration examples.
 *
 * useFormHandler - Generic form state management hook
 * Consolidates common form patterns: state, errors, updateField, validation
 */
import { useState, useCallback, useMemo } from 'react'

import { debugValidationErrors } from './useFormValidation'

export interface FormHandlerOptions<T, E> {
    /** Initial form data */
    initialData: T
    /** Validation function - returns errors object, empty = valid */
    validate?: (data: T) => E
    /** Called when validation passes on submit */
    onSubmit?: (data: T) => Promise<void> | void
    /** Transform field value before setting (e.g., uppercase, trim) */
    transformValue?: (field: keyof T, value: unknown) => unknown
    /** Form name for debug logging */
    formName?: string
}

export interface FormHandlerReturn<T, E> {
    /** Current form data */
    formData: T
    /** Current validation errors */
    errors: E
    /** Whether form is currently submitting */
    isSubmitting: boolean
    /** Update a single field - clears its error automatically */
    updateField: <K extends keyof T>(field: K, value: T[K]) => void
    /** Update multiple fields at once */
    updateFields: (updates: Partial<T>) => void
    /** Set a specific error */
    setFieldError: <K extends keyof E>(field: K, error: E[K]) => void
    /** Clear a specific error */
    clearFieldError: <K extends keyof E>(field: K) => void
    /** Clear all errors */
    clearErrors: () => void
    /** Replace all errors (for custom validation) - also calls debugValidationErrors */
    setValidationErrors: (newErrors: E) => void
    /** Validate form and return whether valid */
    validateForm: () => boolean
    /** Handle form submission with validation */
    handleSubmit: (e?: React.FormEvent) => Promise<boolean>
    /** Reset form to initial state */
    reset: () => void
    /** Reset form with new initial data */
    resetWith: (newData: T) => void
    /** Check if form has been modified from initial state */
    isDirty: boolean
    /** Set submitting state manually */
    setSubmitting: (value: boolean) => void
}

export function useFormHandler<
    T extends object,
    E extends object = Partial<Record<keyof T, string | undefined>>,
>(options: FormHandlerOptions<T, E>): FormHandlerReturn<T, E> {
    const { initialData, validate, onSubmit, transformValue, formName } =
        options

    const [formData, setFormData] = useState<T>(initialData)
    const [errors, setErrors] = useState<E>({} as E)
    const [isSubmitting, setSubmitting] = useState(false)

    // Check if form has been modified
    const isDirty = useMemo(() => {
        return JSON.stringify(formData) !== JSON.stringify(initialData)
    }, [formData, initialData])

    // Update a single field and clear its error
    const updateField = useCallback(
        <K extends keyof T>(field: K, value: T[K]) => {
            const finalValue = transformValue
                ? (transformValue(field, value) as T[K])
                : value
            setFormData((prev) => ({ ...prev, [field]: finalValue }))
            // Clear error for this field
            setErrors((prev) => {
                const fieldKey = field as unknown as keyof E
                if (prev[fieldKey]) {
                    const next = { ...prev }
                    delete next[fieldKey]
                    return next
                }
                return prev
            })
        },
        [transformValue]
    )

    // Update multiple fields at once
    const updateFields = useCallback((updates: Partial<T>) => {
        setFormData((prev) => ({ ...prev, ...updates }))
        // Clear errors for updated fields
        setErrors((prev) => {
            const next = { ...prev }
            let changed = false
            for (const field of Object.keys(updates)) {
                const fieldKey = field as keyof E
                if (next[fieldKey]) {
                    delete next[fieldKey]
                    changed = true
                }
            }
            return changed ? next : prev
        })
    }, [])

    // Set a specific error
    const setFieldError = useCallback(
        <K extends keyof E>(field: K, error: E[K]) => {
            setErrors((prev) => ({ ...prev, [field]: error }))
        },
        []
    )

    // Clear a specific error
    const clearFieldError = useCallback(<K extends keyof E>(field: K) => {
        setErrors((prev) => {
            if (prev[field]) {
                const next = { ...prev }
                delete next[field]
                return next
            }
            return prev
        })
    }, [])

    // Clear all errors
    const clearErrors = useCallback(() => {
        setErrors({} as E)
    }, [])

    // Replace all errors (for custom validation) - also calls debugValidationErrors
    const setValidationErrors = useCallback(
        (newErrors: E) => {
            debugValidationErrors(
                formName || 'Form',
                newErrors as Record<string, unknown>
            )
            setErrors(newErrors)
        },
        [formName]
    )

    // Validate form
    const validateForm = useCallback((): boolean => {
        if (!validate) return true
        const newErrors = validate(formData)
        const hasErrors = Object.keys(newErrors).length > 0
        debugValidationErrors(
            formName || 'Form',
            newErrors as Record<string, unknown>
        )
        setErrors(newErrors)
        return !hasErrors
    }, [formData, validate, formName])

    // Handle form submission
    const handleSubmit = useCallback(
        async (e?: React.FormEvent): Promise<boolean> => {
            e?.preventDefault()

            if (!validateForm()) {
                return false
            }

            if (onSubmit) {
                setSubmitting(true)
                try {
                    await onSubmit(formData)
                    return true
                } finally {
                    setSubmitting(false)
                }
            }

            return true
        },
        [validateForm, onSubmit, formData]
    )

    // Reset form to initial state
    const reset = useCallback(() => {
        setFormData(initialData)
        setErrors({} as E)
        setSubmitting(false)
    }, [initialData])

    // Reset form with new initial data
    const resetWith = useCallback((newData: T) => {
        setFormData(newData)
        setErrors({} as E)
        setSubmitting(false)
    }, [])

    return {
        formData,
        errors,
        isSubmitting,
        updateField,
        updateFields,
        setFieldError,
        clearFieldError,
        clearErrors,
        setValidationErrors,
        validateForm,
        handleSubmit,
        reset,
        resetWith,
        isDirty,
        setSubmitting,
    }
}

export default useFormHandler
