/**
 * useFieldValidation - Reusable hook for field validation with touch tracking
 * Used by both DynamicSectionRenderer and DynamicRepeater to ensure consistent
 * inline validation behavior (regex, min/max value errors)
 */
import { useState, useCallback } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { validateFieldConstraints } from '../utils/validation'
import type { FieldValidationState } from '../utils/validation'
import type { ProductKeyword } from '@/services/productConfig'

interface UseFieldValidationOptions {
    field: ProductKeyword
    value: string
    /** External error from form-level validation (e.g., "Required") */
    externalError?: string
}

interface FieldValidationResult {
    /** Combined error message to display */
    error: string | undefined
    /** Handler to call on blur */
    handleBlur: () => void
    /** Whether field has been touched */
    isTouched: boolean
    /** Validation state details */
    validation: FieldValidationState
}

/**
 * Hook for field validation with touch tracking
 *
 * @example
 * ```tsx
 * const { error, handleBlur } = useFieldValidation({
 *   field,
 *   value,
 *   externalError: errorFields?.has(field.keyword) ? 'Required' : undefined,
 * });
 *
 * return (
 *   <DynamicField
 *     field={field}
 *     value={value}
 *     onChange={onChange}
 *     error={error}
 *     onBlur={handleBlur}
 *   />
 * );
 * ```
 */
export function useFieldValidation({
    field,
    value,
    externalError,
}: UseFieldValidationOptions): FieldValidationResult {
    const { t } = useTranslation()
    const [touched, setTouched] = useState(false)

    const handleBlur = useCallback(() => {
        setTouched(true)
    }, [])

    // Always run validation
    const validation = validateFieldConstraints(value, {
        regex: field.regex,
        keyminvalue: field.keyminvalue,
        keymaxvalue: field.keymaxvalue,
    })

    // Determine which error to show
    let error: string | undefined

    // External errors (from form-level validation) take priority
    if (externalError) {
        error = externalError
    }
    // Inline validation errors only show after touch AND has value
    else if (touched && value && value.trim() !== '') {
        if (validation.regexError) {
            error = t('validation.invalidFormat', 'Invalid format')
        } else if (validation.minValueError) {
            error = t('validation.minValue', { min: field.keyminvalue })
        } else if (validation.maxValueError) {
            error = t('validation.maxValue', { max: field.keymaxvalue })
        }
    }

    return {
        error,
        handleBlur,
        isTouched: touched,
        validation,
    }
}
