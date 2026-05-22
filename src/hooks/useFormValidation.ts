/**
 * useFormValidation - Unified form validation hook
 * Provides field-level and form-level validation with error state management
 */
import { useState, useCallback } from 'react'

/**
 * Debug validation errors - enable via:
 * - URL param: ?debugValidation=true
 * - Console: window.DEBUG_VALIDATION = true
 */
export const debugValidationErrors = (
    formName: string,
    errors: Record<string, unknown>
) => {
    const urlDebug =
        new URLSearchParams(window.location.search).get('debugValidation') ===
        'true'
    const windowDebug = (window as unknown as { DEBUG_VALIDATION?: boolean })
        .DEBUG_VALIDATION

    if ((urlDebug || windowDebug) && Object.keys(errors).length > 0) {
        console.group(`[${formName}] Validation Errors`)
        console.log('Error keys:', Object.keys(errors))
        console.log('Full errors:', JSON.stringify(errors, null, 2))
        console.groupEnd()
    }
}
import {
    validatePan,
    validateGstin,
    validateEmail,
    validatePhone,
    validatePincode,
    validateAadhaar,
    isRequired,
    minLength as minLengthValidator,
    maxLength as maxLengthValidator,
    isNumeric,
    isDecimal,
    isAlphanumeric,
    VALIDATION_MESSAGES,
} from '@/pages/NewBusiness/Shared/utils/validation'

// Validation rule types
export type ValidationRule =
    | { type: 'required'; message?: string }
    | { type: 'email'; message?: string }
    | { type: 'phone'; message?: string }
    | { type: 'pan'; message?: string }
    | { type: 'gstin'; message?: string }
    | { type: 'pincode'; message?: string }
    | { type: 'aadhaar'; message?: string }
    | { type: 'minLength'; value: number; message?: string }
    | { type: 'maxLength'; value: number; message?: string }
    | { type: 'pattern'; value: RegExp; message?: string }
    | { type: 'numeric'; message?: string }
    | { type: 'decimal'; message?: string }
    | { type: 'alphanumeric'; message?: string }
    | { type: 'custom'; validator: (value: string) => boolean; message: string }

// Validation schema - maps field names to rules
export type ValidationSchema = Record<string, ValidationRule[]>

// Error state
export type ValidationErrors = Record<string, string>

/**
 * useFormValidation hook
 * @returns {object} Validation utilities and state
 */
export const useFormValidation = () => {
    const [errors, setErrors] = useState<ValidationErrors>({})

    /**
     * Validates a single field against rules
     * @param fieldName - The field name (currently unused but kept for API consistency)
     * @param value - The field value
     * @param rules - Array of validation rules
     * @returns {string | null} Error message or null if valid
     */
    const validateField = useCallback(
        (
            _fieldName: string,
            value: string | undefined | null,
            rules: ValidationRule[]
        ): string | null => {
            const stringValue = value?.toString() || ''

            for (const rule of rules) {
                switch (rule.type) {
                    case 'required':
                        if (!isRequired(stringValue)) {
                            return rule.message || VALIDATION_MESSAGES.REQUIRED
                        }
                        break

                    case 'email':
                        if (stringValue && !validateEmail(stringValue)) {
                            return rule.message || VALIDATION_MESSAGES.EMAIL
                        }
                        break

                    case 'phone':
                        if (stringValue && !validatePhone(stringValue)) {
                            return rule.message || VALIDATION_MESSAGES.PHONE
                        }
                        break

                    case 'pan':
                        if (stringValue && !validatePan(stringValue)) {
                            return rule.message || VALIDATION_MESSAGES.PAN
                        }
                        break

                    case 'gstin':
                        if (stringValue && !validateGstin(stringValue)) {
                            return rule.message || VALIDATION_MESSAGES.GSTIN
                        }
                        break

                    case 'pincode':
                        if (stringValue && !validatePincode(stringValue)) {
                            return rule.message || VALIDATION_MESSAGES.PINCODE
                        }
                        break

                    case 'aadhaar':
                        if (stringValue && !validateAadhaar(stringValue)) {
                            return rule.message || VALIDATION_MESSAGES.AADHAAR
                        }
                        break

                    case 'minLength':
                        if (
                            stringValue &&
                            !minLengthValidator(stringValue, rule.value)
                        ) {
                            return (
                                rule.message ||
                                `Minimum length is ${rule.value} characters`
                            )
                        }
                        break

                    case 'maxLength':
                        if (
                            stringValue &&
                            !maxLengthValidator(stringValue, rule.value)
                        ) {
                            return (
                                rule.message ||
                                `Maximum length is ${rule.value} characters`
                            )
                        }
                        break

                    case 'pattern':
                        if (stringValue && !rule.value.test(stringValue)) {
                            return rule.message || 'Invalid format'
                        }
                        break

                    case 'numeric':
                        if (stringValue && !isNumeric(stringValue)) {
                            return rule.message || 'Must be a valid number'
                        }
                        break

                    case 'decimal':
                        if (stringValue && !isDecimal(stringValue)) {
                            return (
                                rule.message || 'Must be a valid decimal number'
                            )
                        }
                        break

                    case 'alphanumeric':
                        if (stringValue && !isAlphanumeric(stringValue)) {
                            return (
                                rule.message ||
                                'Must contain only letters and numbers'
                            )
                        }
                        break

                    case 'custom':
                        if (stringValue && !rule.validator(stringValue)) {
                            return rule.message
                        }
                        break
                }
            }

            return null
        },
        []
    )

    /**
     * Validates entire form against schema
     * @param formData - Form data object
     * @param schema - Validation schema
     * @returns {boolean} True if form is valid
     */
    const validateForm = useCallback(
        (
            formData: Record<string, unknown>,
            schema: ValidationSchema
        ): boolean => {
            const newErrors: ValidationErrors = {}

            // Validate each field in schema
            Object.entries(schema).forEach(([fieldName, rules]) => {
                const value = formData[fieldName]
                const error = validateField(fieldName, value as string, rules)
                if (error) {
                    newErrors[fieldName] = error
                }
            })

            debugValidationErrors('FormValidation', newErrors)
            setErrors(newErrors)
            return Object.keys(newErrors).length === 0
        },
        [validateField]
    )

    /**
     * Validates single field and updates error state
     * @param fieldName - The field name
     * @param value - The field value
     * @param rules - Array of validation rules
     * @returns {boolean} True if field is valid
     */
    const validateSingleField = useCallback(
        (
            fieldName: string,
            value: string | undefined | null,
            rules: ValidationRule[]
        ): boolean => {
            const error = validateField(fieldName, value, rules)

            setErrors((prev) => {
                if (error) {
                    return { ...prev, [fieldName]: error }
                } else {
                    const { [fieldName]: _, ...rest } = prev
                    return rest
                }
            })

            return !error
        },
        [validateField]
    )

    /**
     * Sets error for a specific field
     * @param fieldName - The field name
     * @param error - Error message
     */
    const setFieldError = useCallback((fieldName: string, error: string) => {
        setErrors((prev) => ({ ...prev, [fieldName]: error }))
    }, [])

    /**
     * Clears error for a specific field
     * @param fieldName - The field name
     */
    const clearFieldError = useCallback((fieldName: string) => {
        setErrors((prev) => {
            const { [fieldName]: _, ...rest } = prev
            return rest
        })
    }, [])

    /**
     * Clears all errors
     */
    const clearErrors = useCallback(() => {
        setErrors({})
    }, [])

    /**
     * Check if form is valid (no errors)
     */
    const isValid = Object.keys(errors).length === 0

    return {
        errors,
        isValid,
        validateField,
        validateForm,
        validateSingleField,
        setFieldError,
        clearFieldError,
        clearErrors,
    }
}

export default useFormValidation
