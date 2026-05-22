/**
 * formHandlers - Common form handling patterns
 *
 * Extract reusable form change handler logic used across wizard steps.
 * Provides type-safe handlers for field changes and repeater updates.
 */

/**
 * Create a field change handler with optional keyword-to-field mapping
 *
 * @param updateFormData - Function to update form state
 * @param fieldMapping - Optional mapping of API keywords to form field names
 * @returns Handler function for field changes
 *
 * @example
 * ```tsx
 * const handleFieldChange = createFieldChangeHandler(
 *   updateFormData,
 *   {
 *     POLICY_TYPE: 'policyType',
 *     POLICY_START_DATE: 'policyStartDate'
 *   }
 * );
 * // Usage in DynamicField
 * <DynamicField
 *   onChange={handleFieldChange}
 *   {...field}
 * />
 * ```
 */
export function createFieldChangeHandler<T extends Record<string, any>>(
    updateFormData: (updates: Partial<T>) => void,
    fieldMapping?: Record<string, keyof T>
): (keyword: string, value: string) => void {
    return (keyword: string, value: string) => {
        // Apply field mapping if provided
        if (fieldMapping) {
            const mappedField = fieldMapping[keyword]
            if (mappedField) {
                updateFormData({ [mappedField]: value } as Partial<T>)
            }
        }

        // Always store with original keyword
        updateFormData({ [keyword]: value } as Partial<T>)
    }
}

/**
 * Create a repeater change handler for array-based repeater records
 *
 * @param updateFormData - Function to update form state
 * @param formData - Current form data (needed to merge with existing repeaters)
 * @returns Handler function for repeater records change
 *
 * @example
 * ```tsx
 * import type { RepeaterRecord } from '../components';
 *
 * const handleRepeaterChange = createRepeaterChangeHandler(
 *   updateFormData,
 *   formData
 * );
 *
 * // Usage in DynamicRepeater component
 * <DynamicRepeater
 *   onRecordsChange={(records) => handleRepeaterChange('CLAIMS', records)}
 *   {...repeaterField}
 * />
 * ```
 */
export function createRepeaterChangeHandler<
    T extends { repeaters?: Record<string, unknown[]> },
>(
    updateFormData: (updates: Partial<T>) => void,
    formData: T
): (repeaterKeyword: string, records: unknown[]) => void {
    return (repeaterKeyword: string, records: unknown[]) => {
        updateFormData({
            repeaters: {
                ...formData.repeaters,
                [repeaterKeyword]: records,
            },
        } as Partial<T>)
    }
}

/**
 * Create a simple field change handler without mapping
 *
 * Shorthand for createFieldChangeHandler without field mapping.
 *
 * @param updateFormData - Function to update form state
 * @returns Handler function for field changes
 *
 * @example
 * ```tsx
 * const handleFieldChange = createSimpleFieldChangeHandler(updateFormData);
 * ```
 */
export function createSimpleFieldChangeHandler<T extends Record<string, any>>(
    updateFormData: (updates: Partial<T>) => void
): (keyword: string, value: string) => void {
    return createFieldChangeHandler(updateFormData)
}

/**
 * Utility to handle checkbox changes for Yes/No fields
 *
 * @param updateFormData - Function to update form state
 * @returns Handler function for checkbox changes
 *
 * @example
 * ```tsx
 * const handleCheckboxChange = createCheckboxChangeHandler(updateFormData);
 * handleCheckboxChange('FLOATER_FLAG', true); // Sets to 'Y'
 * handleCheckboxChange('FLOATER_FLAG', false); // Sets to 'N'
 * ```
 */
export function createCheckboxChangeHandler<T extends Record<string, any>>(
    updateFormData: (updates: Partial<T>) => void
): (keyword: string, checked: boolean) => void {
    return (keyword: string, checked: boolean) => {
        updateFormData({ [keyword]: checked ? 'Y' : 'N' } as Partial<T>)
    }
}
