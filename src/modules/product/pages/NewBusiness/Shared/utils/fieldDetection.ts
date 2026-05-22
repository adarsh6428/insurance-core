/**
 * fieldDetection.ts - Utilities for detecting field types based on keyword patterns
 *
 * Used to automatically determine field rendering behavior (currency formatting,
 * date pickers, yes/no toggles, etc.) based on keyword naming conventions.
 */

/**
 * Patterns for detecting currency fields
 */
const CURRENCY_PATTERNS = [
    'AMOUNT',
    '_AMT',
    'PRICE',
    'VALUE',
    '_SI',
    'CHARGES',
    'PREMIUM',
    'DEDUCTIBLE',
    'LIMIT',
    'SUM',
    'COST',
    'FEE',
] as const

/**
 * Patterns for detecting date fields
 */
const DATE_PATTERNS = [
    '_DATE',
    'DATE_',
    'STARTDATE',
    'ENDDATE',
    'DOB',
    'INCEPTION',
    'EXPIRY',
] as const

/**
 * Patterns for detecting yes/no toggle fields
 */
const YESNO_PATTERNS = [
    '^HAS',
    '^IS',
    '^WAS',
    '_FLAG$',
    '^INCLUDE',
    '^REQUIRE',
] as const

/**
 * Patterns for detecting percentage fields
 */
const PERCENTAGE_PATTERNS = ['_RATE', '_PCT', 'PERCENTAGE', '_PERCENT'] as const

/**
 * Field type detection result
 */
export interface FieldTypeInfo {
    isCurrency: boolean
    isDate: boolean
    isYesNo: boolean
    isPercentage: boolean
    isTextArea: boolean
    isEmail: boolean
    isPhone: boolean
}

/**
 * Detect field type based on keyword pattern
 * @param keyword - Field keyword/name
 * @param dataType - Optional data type from API
 * @returns Field type information
 */
export const detectFieldType = (
    keyword: string,
    dataType?: string
): FieldTypeInfo => {
    const kw = keyword.toUpperCase()

    return {
        isCurrency: CURRENCY_PATTERNS.some((pattern) => kw.includes(pattern)),
        isDate:
            DATE_PATTERNS.some((pattern) => kw.includes(pattern)) ||
            dataType?.toLowerCase() === 'date',
        isYesNo:
            YESNO_PATTERNS.some((pattern) => new RegExp(pattern).test(kw)) &&
            !kw.includes('FLAGCOVER'), // Exclude coverage flags
        isPercentage: PERCENTAGE_PATTERNS.some((pattern) =>
            kw.includes(pattern)
        ),
        isTextArea:
            kw.includes('DESC') ||
            kw.includes('DESCRIPTION') ||
            kw.includes('NOTES') ||
            kw.includes('REMARKS') ||
            kw.includes('ADDRESS'),
        isEmail: kw.includes('EMAIL') || kw.includes('MAIL'),
        isPhone:
            kw.includes('PHONE') ||
            kw.includes('MOBILE') ||
            kw.includes('CONTACT') ||
            kw.includes('TEL'),
    }
}

/**
 * Check if a value represents "Yes"
 */
export const isYesValue = (value: string | undefined | null): boolean => {
    if (!value) return false
    const normalized = value.toUpperCase().trim()
    return (
        normalized === 'Y' ||
        normalized === 'YES' ||
        normalized === 'TRUE' ||
        normalized === '1'
    )
}

/**
 * Check if a value represents "No"
 */
export const isNoValue = (value: string | undefined | null): boolean => {
    if (!value) return false
    const normalized = value.toUpperCase().trim()
    return (
        normalized === 'N' ||
        normalized === 'NO' ||
        normalized === 'FALSE' ||
        normalized === '0'
    )
}

/**
 * Get badge styling class for Yes/No values
 */
export const getYesNoBadgeClass = (
    value: string | undefined | null
): string => {
    if (isYesValue(value)) {
        return 'bg-emerald-100 dark:bg-slate-800 text-emerald-700 dark:text-emerald-400'
    }
    if (isNoValue(value)) {
        return 'bg-rose-100 dark:bg-slate-800 text-rose-700 dark:text-rose-400'
    }
    return 'bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400'
}

/**
 * Check if field should have rupee prefix
 */
export const hasRupeePrefix = (keyword: string): boolean => {
    return detectFieldType(keyword).isCurrency
}

/**
 * Check if field should show percentage suffix
 */
export const hasPercentageSuffix = (keyword: string): boolean => {
    return detectFieldType(keyword).isPercentage
}
