/**
 * Centralized Validation Service
 *
 * Provides unified validation logic for all Quote wizards.
 * Validation rules are dynamically loaded from the ProductConfig API.
 *
 * ARCHITECTURE:
 * - API-driven: Uses `ismandatory`, `regex`, `minlength`, `maxlength`, etc. from API
 * - LOB-agnostic: Works with any LOB using step-section configurations
 * - Extensible: Supports custom validators for complex scenarios
 */

import type { ProductKeyword, ProductConfig } from '@/services/productConfig'
import type {
    StepConfig,
    StepValidationResult,
    FieldValidationResult,
    BaseFormData,
    WizardConfig,
} from '@/types'

// Import field-level validators
import {
    validatePan,
    validateGstin,
    validateEmail,
    validatePhone,
    validatePincode,
    validateAadhaar,
    validateRegex,
    validateNumericRange,
    VALIDATION_MESSAGES,
} from '@/pages/NewBusiness/Shared/utils/validation'

/**
 * Validation Service Class
 * Centralized validation logic for all wizards
 */
export class ValidationService {
    private config: ProductConfig
    private checkFieldVisibility: (
        keyword: string,
        formData: Record<string, string>
    ) => boolean

    constructor(
        config: ProductConfig,
        checkFieldVisibility: (
            keyword: string,
            formData: Record<string, string>
        ) => boolean
    ) {
        this.config = config
        this.checkFieldVisibility = checkFieldVisibility
    }

    /**
     * Get fields for given section names
     */
    private getSectionFields(sections: string[]): ProductKeyword[] {
        return this.config.keywords.filter((kw) => {
            const section = kw.keywordsection?.toUpperCase() ?? ''
            return sections.some((s) => section === (s?.toUpperCase() ?? ''))
        })
    }

    /**
     * Validate a single field value against its API-defined rules
     */
    validateField(
        field: ProductKeyword,
        value: unknown,
        formData: Record<string, string>
    ): FieldValidationResult {
        const stringValue = String(value || '').trim()

        // Check if field is visible (based on dependencies)
        const isVisible = this.checkFieldVisibility(field.keyword, formData)
        if (!isVisible) {
            return { isValid: true, keyword: field.keyword }
        }

        // Skip disabled fields (auto-calculated)
        if (field.defaultuibehavior?.toUpperCase() === 'DISABLE') {
            return { isValid: true, keyword: field.keyword }
        }

        // Check mandatory
        if (field.ismandatory) {
            if (!stringValue || stringValue === '') {
                return {
                    isValid: false,
                    keyword: field.keyword,
                    message: `${field.keywordcaption || field.keyword} is required`,
                }
            }
        }

        // Skip further validation if value is empty and not mandatory
        if (!stringValue) {
            return { isValid: true, keyword: field.keyword }
        }

        // Regex validation (using shared validator)
        if (field.regex && !validateRegex(stringValue, field.regex)) {
            return {
                isValid: false,
                keyword: field.keyword,
                message: `${field.keywordcaption} has invalid format`,
            }
        }

        // Min length validation
        if (field.minlength != null && stringValue.length < field.minlength) {
            return {
                isValid: false,
                keyword: field.keyword,
                message: `${field.keywordcaption} must be at least ${field.minlength} characters`,
            }
        }

        // Max length validation
        if (field.maxlength != null && stringValue.length > field.maxlength) {
            return {
                isValid: false,
                keyword: field.keyword,
                message: `${field.keywordcaption} must be at most ${field.maxlength} characters`,
            }
        }

        // Numeric validations (using shared validator)
        const numericResult = validateNumericRange(
            stringValue,
            field.keyminvalue,
            field.keymaxvalue
        )
        if (numericResult.minError) {
            return {
                isValid: false,
                keyword: field.keyword,
                message: `${field.keywordcaption} must be at least ${field.keyminvalue}`,
            }
        }
        if (numericResult.maxError) {
            return {
                isValid: false,
                keyword: field.keyword,
                message: `${field.keywordcaption} must be at most ${field.keymaxvalue}`,
            }
        }

        // Special field validations based on keyword patterns
        const keywordUpper = field.keyword?.toUpperCase() ?? ''

        if (keywordUpper.includes('PAN')) {
            if (!validatePan(stringValue)) {
                return {
                    isValid: false,
                    keyword: field.keyword,
                    message: VALIDATION_MESSAGES.PAN,
                }
            }
        }

        if (keywordUpper.includes('GSTIN') || keywordUpper.includes('GST')) {
            if (stringValue.length > 0 && !validateGstin(stringValue)) {
                return {
                    isValid: false,
                    keyword: field.keyword,
                    message: VALIDATION_MESSAGES.GSTIN,
                }
            }
        }

        if (keywordUpper.includes('EMAIL')) {
            if (!validateEmail(stringValue)) {
                return {
                    isValid: false,
                    keyword: field.keyword,
                    message: VALIDATION_MESSAGES.EMAIL,
                }
            }
        }

        if (keywordUpper.includes('MOBILE') || keywordUpper.includes('PHONE')) {
            if (!validatePhone(stringValue)) {
                return {
                    isValid: false,
                    keyword: field.keyword,
                    message: VALIDATION_MESSAGES.PHONE,
                }
            }
        }

        if (keywordUpper.includes('PINCODE') || keywordUpper.includes('PIN')) {
            if (!validatePincode(stringValue)) {
                return {
                    isValid: false,
                    keyword: field.keyword,
                    message: VALIDATION_MESSAGES.PINCODE,
                }
            }
        }

        if (
            keywordUpper.includes('AADHAAR') ||
            keywordUpper.includes('AADHAR')
        ) {
            if (!validateAadhaar(stringValue)) {
                return {
                    isValid: false,
                    keyword: field.keyword,
                    message: VALIDATION_MESSAGES.AADHAAR,
                }
            }
        }

        return { isValid: true, keyword: field.keyword }
    }

    /**
     * Validate all fields in a step based on step configuration
     */
    validateStep(
        stepConfig: StepConfig,
        formData: Record<string, unknown>
    ): StepValidationResult {
        const values = formData as Record<string, string>
        const errors = new Set<string>()
        const fieldErrors: FieldValidationResult[] = []

        // Run custom validation first (if defined)
        if (stepConfig.customValidation) {
            const customResult = stepConfig.customValidation(
                formData as BaseFormData,
                {} as WizardConfig
            )
            if (customResult && !customResult.valid) {
                return customResult
            }
        }

        // Skip API validation if configured
        if (stepConfig.skipApiValidation || stepConfig.sections.length === 0) {
            return { valid: true, errors, fieldErrors }
        }

        // Get fields for the step's sections
        const fields = this.getSectionFields(stepConfig.sections)

        // Validate each field
        for (const field of fields) {
            const value = values[field.keyword]
            const result = this.validateField(field, value, values)

            if (!result.isValid) {
                errors.add(field.keyword)
                fieldErrors.push(result)
            }
        }

        if (errors.size > 0) {
            const firstError = fieldErrors[0]
            return {
                valid: false,
                message:
                    firstError?.message || 'Please fill all required fields',
                errors,
                fieldErrors,
            }
        }

        return { valid: true, errors, fieldErrors }
    }

    /**
     * Validate all steps up to a given step
     */
    validateAllSteps(
        steps: StepConfig[],
        formData: Record<string, unknown>,
        upToStep?: number
    ): StepValidationResult {
        const allErrors = new Set<string>()
        const allFieldErrors: FieldValidationResult[] = []

        const stepsToValidate = upToStep
            ? steps.filter((s) => s.id <= upToStep)
            : steps

        for (const step of stepsToValidate) {
            const result = this.validateStep(step, formData)
            if (!result.valid) {
                result.errors.forEach((e) => allErrors.add(e))
                allFieldErrors.push(...result.fieldErrors)
            }
        }

        if (allErrors.size > 0) {
            return {
                valid: false,
                message: `${allErrors.size} field(s) require attention`,
                errors: allErrors,
                fieldErrors: allFieldErrors,
            }
        }

        return { valid: true, errors: allErrors, fieldErrors: allFieldErrors }
    }

    /**
     * Get list of mandatory fields for a step
     */
    getMandatoryFields(stepConfig: StepConfig): ProductKeyword[] {
        if (stepConfig.skipApiValidation || stepConfig.sections.length === 0) {
            return []
        }
        const fields = this.getSectionFields(stepConfig.sections)
        return fields.filter((f) => f.ismandatory)
    }

    /**
     * Check if a specific field has an error
     */
    hasFieldError(keyword: string, formData: Record<string, string>): boolean {
        const field = this.config.keywords.find((k) => k.keyword === keyword)
        if (!field) return false
        const result = this.validateField(field, formData[keyword], formData)
        return !result.isValid
    }
}

/**
 * Create a ValidationService instance
 */
export const createValidationService = (
    config: ProductConfig,
    checkFieldVisibility: (
        keyword: string,
        formData: Record<string, string>
    ) => boolean
): ValidationService => {
    return new ValidationService(config, checkFieldVisibility)
}
