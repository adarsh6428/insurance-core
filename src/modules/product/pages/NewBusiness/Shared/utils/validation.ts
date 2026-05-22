/**
 * Shared Validation Utilities
 * Common validation functions for quote wizard forms
 */

import type { ProductKeyword } from '@/services/productConfig/types'

// PAN Card validation (Indian format: AAAAA9999A)
export const validatePan = (pan: string): boolean => {
    const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/
    return panRegex.test(pan.toUpperCase())
}

// GSTIN validation (Indian format)
export const validateGstin = (gstin: string): boolean => {
    const gstinRegex =
        /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/
    return gstinRegex.test(gstin.toUpperCase())
}

// Email validation
export const validateEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    return emailRegex.test(email)
}

// Indian phone number validation (10 digits starting with 6-9)
export const validatePhone = (phone: string): boolean => {
    const phoneRegex = /^[6-9]\d{9}$/
    return phoneRegex.test(phone)
}

// Pincode validation (Indian format: 6 digits)
export const validatePincode = (pincode: string): boolean => {
    const pincodeRegex = /^[1-9][0-9]{5}$/
    return pincodeRegex.test(pincode)
}

// Aadhaar validation (12 digits)
export const validateAadhaar = (aadhaar: string): boolean => {
    const aadhaarRegex = /^[2-9]{1}[0-9]{11}$/
    return aadhaarRegex.test(aadhaar)
}

// Generic required field validation
export const isRequired = (value: string | undefined | null): boolean => {
    return value !== undefined && value !== null && value.trim().length > 0
}

// Minimum length validation
export const minLength = (value: string, min: number): boolean => {
    return value.length >= min
}

// Maximum length validation
export const maxLength = (value: string, max: number): boolean => {
    return value.length <= max
}

// Numeric validation
export const isNumeric = (value: string): boolean => {
    return /^\d+$/.test(value)
}

// Decimal validation
export const isDecimal = (value: string): boolean => {
    return /^\d+(\.\d+)?$/.test(value)
}

// Calculate age from date of birth
export const calculateAge = (dateOfBirth: string): number => {
    if (!dateOfBirth) return 0
    const birthDate = new Date(dateOfBirth)
    const today = new Date()
    let age = today.getFullYear() - birthDate.getFullYear()
    const monthDiff = today.getMonth() - birthDate.getMonth()
    if (
        monthDiff < 0 ||
        (monthDiff === 0 && today.getDate() < birthDate.getDate())
    ) {
        age--
    }
    return age
}

// Alphanumeric validation
export const isAlphanumeric = (value: string): boolean => {
    return /^[a-zA-Z0-9]+$/.test(value)
}

// Validation result type
export interface ValidationResult {
    isValid: boolean
    message?: string
}

// Field validator with custom message
export const validateField = (
    value: string,
    validators: Array<(val: string) => boolean>,
    errorMessages: string[]
): ValidationResult => {
    for (let i = 0; i < validators.length; i++) {
        if (!validators[i](value)) {
            return {
                isValid: false,
                message: errorMessages[i] || 'Invalid value',
            }
        }
    }
    return { isValid: true }
}

// Common field validation configurations
export const VALIDATION_MESSAGES = {
    PAN: 'Please enter a valid PAN (e.g., ABCDE1234F)',
    GSTIN: 'Please enter a valid GSTIN',
    EMAIL: 'Please enter a valid email address',
    PHONE: 'Please enter a valid 10-digit mobile number',
    PINCODE: 'Please enter a valid 6-digit pincode',
    AADHAAR: 'Please enter a valid 12-digit Aadhaar number',
    REQUIRED: 'This field is required',
}

// ============================================
// Composable Validation Functions
// Used by both ValidationService and DynamicSectionRenderer
// ============================================

/**
 * Validate value against regex pattern
 * Returns true if valid (or no pattern/empty value)
 */
export const validateRegex = (
    value: string,
    pattern?: string | null
): boolean => {
    if (!pattern || !value) return true
    try {
        const regex = new RegExp(pattern)
        return regex.test(value)
    } catch {
        return true // Invalid regex pattern, skip validation
    }
}

/**
 * Validation result for numeric value checks
 */
export interface NumericValidationResult {
    minError: boolean
    maxError: boolean
}

/**
 * Validate numeric value against min/max constraints
 */
export const validateNumericRange = (
    value: string,
    minValue?: number | null,
    maxValue?: number | null
): NumericValidationResult => {
    const numericValue = parseFloat(value)
    const hasMin = minValue != null && !isNaN(Number(minValue))
    const hasMax = maxValue != null && !isNaN(Number(maxValue))

    return {
        minError: hasMin && !isNaN(numericValue) && numericValue < minValue!,
        maxError: hasMax && !isNaN(numericValue) && numericValue > maxValue!,
    }
}

/**
 * Full field validation result
 */
export interface FieldValidationState {
    isValid: boolean
    regexError: boolean
    minValueError: boolean
    maxValueError: boolean
}

/**
 * Validate a field value against all API-defined constraints
 * Returns validation state for UI display
 */
export const validateFieldConstraints = (
    value: string,
    constraints: {
        regex?: string | null
        keyminvalue?: number | null
        keymaxvalue?: number | null
    }
): FieldValidationState => {
    const regexError = !validateRegex(value, constraints.regex)
    const numericResult = validateNumericRange(
        value,
        constraints.keyminvalue,
        constraints.keymaxvalue
    )

    return {
        isValid:
            !regexError && !numericResult.minError && !numericResult.maxError,
        regexError,
        minValueError: numericResult.minError,
        maxValueError: numericResult.maxError,
    }
}

/**
 * Validates a keyword field value against all configured constraints.
 *
 * Checks (in order, first failure wins):
 * 1. Mandatory (ismandatory)
 * 2. Regex pattern (regex)
 * 3. Min/max string length (minlength, maxlength)
 * 4. Numeric range (keyminvalue, keymaxvalue)
 * 5. Special patterns by keyword name (PAN, GSTIN, EMAIL, PHONE, PINCODE, AADHAAR)
 */
export function validateKeywordValue(
    field: ProductKeyword,
    value: unknown
): { isValid: boolean; message?: string } {
    const stringValue = String(value || '').trim()
    const caption = field.keywordcaption || field.keyword

    // 1. Mandatory
    if (field.ismandatory && !stringValue) {
        return { isValid: false, message: `${caption} is required` }
    }

    // Skip further checks if empty & not mandatory
    if (!stringValue) return { isValid: true }

    // 2. Regex
    if (field.regex && !validateRegex(stringValue, field.regex)) {
        return { isValid: false, message: `${caption} has invalid format` }
    }

    // 3. Min/max length
    if (field.minlength != null && stringValue.length < field.minlength) {
        return {
            isValid: false,
            message: `${caption} must be at least ${field.minlength} characters`,
        }
    }
    if (field.maxlength != null && stringValue.length > field.maxlength) {
        return {
            isValid: false,
            message: `${caption} must be at most ${field.maxlength} characters`,
        }
    }

    // 4. Numeric range
    const numericResult = validateNumericRange(
        stringValue,
        field.keyminvalue,
        field.keymaxvalue
    )
    if (numericResult.minError) {
        return {
            isValid: false,
            message: `${caption} must be at least ${field.keyminvalue}`,
        }
    }
    if (numericResult.maxError) {
        return {
            isValid: false,
            message: `${caption} must be at most ${field.keymaxvalue}`,
        }
    }

    // 5. Special patterns by keyword name
    const kwUpper = field.keyword?.toUpperCase() ?? ''
    if (kwUpper.includes('PAN') && !validatePan(stringValue)) {
        return { isValid: false, message: VALIDATION_MESSAGES.PAN }
    }
    if (
        (kwUpper.includes('GSTIN') || kwUpper.includes('GST')) &&
        stringValue.length > 0 &&
        !validateGstin(stringValue)
    ) {
        return { isValid: false, message: VALIDATION_MESSAGES.GSTIN }
    }
    if (kwUpper.includes('EMAIL') && !validateEmail(stringValue)) {
        return { isValid: false, message: VALIDATION_MESSAGES.EMAIL }
    }
    if (
        (kwUpper.includes('MOBILE') || kwUpper.includes('PHONE')) &&
        !validatePhone(stringValue)
    ) {
        return { isValid: false, message: VALIDATION_MESSAGES.PHONE }
    }
    if (
        (kwUpper.includes('PINCODE') || kwUpper.includes('PIN')) &&
        !validatePincode(stringValue)
    ) {
        return { isValid: false, message: VALIDATION_MESSAGES.PINCODE }
    }
    if (
        (kwUpper.includes('AADHAAR') || kwUpper.includes('AADHAR')) &&
        !validateAadhaar(stringValue)
    ) {
        return { isValid: false, message: VALIDATION_MESSAGES.AADHAAR }
    }

    return { isValid: true }
}
