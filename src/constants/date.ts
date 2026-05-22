/**
 * Date Configuration
 * Single source of truth for all date formats
 *
 * Default formats:
 *   UI:  dd-MMM-yyyy  (e.g. 28-Dec-2025)
 *   API: yyyy-MM-dd   (e.g. 2025-12-28)
 *
 * Client apps can override via initializeClientConfig({ dateUIFormat, dateAPIFormat })
 */
import { format, parse, isValid } from 'date-fns'
import { getClientConfig } from '../config/client'

// ============ FORMAT CONSTANTS ============
// Old format constants (before client-config-aware overrides):
// export const DATE_FORMATS = {
//   display: 'dd-MM-yyyy',              // UI display: 28-12-2025
//   input: 'yyyy-MM-dd',                // HTML inputs: 2025-12-28
//   api: 'yyyy-MM-dd',                  // API date: 2025-12-28
//   apiDatetime: 'yyyy-MM-dd HH:mm:ss', // API datetime: 2025-12-28 14:30:00
// } as const;

// Defaults — client config overrides are applied via getDateFormats()
const DEFAULT_DATE_FORMATS = {
    display: 'dd-MMM-yyyy', // UI display: 28-Dec-2025
    input: 'yyyy-MM-dd', // HTML inputs: 2025-12-28
    api: 'yyyy-MM-dd', // API date: 2025-12-28
    apiDatetime: 'yyyy-MM-dd HH:mm:ss', // API datetime: 2025-12-28 14:30:00
}

/** Get resolved date formats (respects client config overrides) */
export function getDateFormats() {
    const config = getClientConfig()
    return {
        display: config.dateUIFormat || DEFAULT_DATE_FORMATS.display,
        input: DEFAULT_DATE_FORMATS.input,
        api: config.dateAPIFormat || DEFAULT_DATE_FORMATS.api,
        apiDatetime:
            (config.dateAPIFormat || DEFAULT_DATE_FORMATS.api) + ' HH:mm:ss',
    }
}

/** @deprecated Use getDateFormats() for client-config-aware formats */
export const DATE_FORMATS = DEFAULT_DATE_FORMATS

// ============ FORMATTING FUNCTIONS ============

/** Format date for display */
export const formatDisplayDate = (
    date: string | Date | null | undefined
): string => {
    if (!date) return '-'
    const d = typeof date === 'string' ? new Date(date) : date
    return isValid(d) ? format(d, getDateFormats().display) : '-'
}

/** Format date for HTML input */
export const formatInputDate = (date: Date | null | undefined): string => {
    if (!date || !isValid(date)) return ''
    return format(date, getDateFormats().input)
}

/** Format date for API */
export const formatApiDate = (
    date: string | Date | null | undefined
): string => {
    if (!date) return ''
    if (typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date))
        return date
    const d = typeof date === 'string' ? new Date(date) : date
    return isValid(d) ? format(d, getDateFormats().api) : ''
}

/** Format datetime for API */
export const formatApiDatetime = (date: Date | null | undefined): string => {
    if (!date || !isValid(date)) return ''
    return format(date, getDateFormats().apiDatetime)
}

/** Format date range for display */
export const formatDateRange = (
    startDate: string | null | undefined,
    endDate: string | null | undefined
): string => {
    const start = formatDisplayDate(startDate)
    const end = formatDisplayDate(endDate)
    if (start === '-' && end === '-') return '-'
    if (start === '-') return end
    if (end === '-') return start
    return `${start} to ${end}`
}

/** Get today in API format */
export const getTodayApiFormat = (): string =>
    format(new Date(), getDateFormats().api)

/** Get today in input format */
export const getTodayInputFormat = (): string =>
    format(new Date(), getDateFormats().input)

// ============ PARSING FUNCTIONS ============

/** Parse any date string to Date */
export const parseDate = (dateStr: string | null | undefined): Date | null => {
    if (!dateStr) return null
    const date = new Date(dateStr)
    return isValid(date) ? date : null
}

/** Parse API date to Date */
export const parseApiDate = (
    dateStr: string | null | undefined
): Date | null => {
    if (!dateStr) return null
    const date = parse(dateStr, getDateFormats().api, new Date())
    return isValid(date) ? date : null
}

// ============ DATE COMPARISON UTILITIES ============
// These functions handle timezone issues when comparing dates
// JavaScript's new Date('2026-01-24') parses as UTC midnight, not local midnight
// This causes comparison issues in timezones ahead of UTC (like IST)

/**
 * Parse date string to local midnight Date
 * Use this when comparing dates to avoid timezone issues
 */
export const parseLocalDate = (
    dateStr: string | Date | null | undefined
): Date | null => {
    if (!dateStr) return null
    const date =
        typeof dateStr === 'string' ? new Date(dateStr) : new Date(dateStr)
    if (!isValid(date)) return null
    date.setHours(0, 0, 0, 0)
    return date
}

/**
 * Compare two dates ignoring time component
 * Returns: -1 if date1 < date2, 0 if equal, 1 if date1 > date2
 */
export const compareDates = (
    date1: string | Date | null | undefined,
    date2: string | Date | null | undefined
): number => {
    const d1 = parseLocalDate(date1)
    const d2 = parseLocalDate(date2)
    if (!d1 || !d2) return 0
    if (d1 < d2) return -1
    if (d1 > d2) return 1
    return 0
}

/**
 * Check if a date is within a range (inclusive)
 */
export const isDateInRange = (
    date: string | Date | null | undefined,
    min: string | Date | null | undefined,
    max: string | Date | null | undefined
): boolean => {
    const d = parseLocalDate(date)
    if (!d) return false
    const minDate = parseLocalDate(min)
    const maxDate = parseLocalDate(max)
    if (minDate && d < minDate) return false
    if (maxDate && d > maxDate) return false
    return true
}

/**
 * Check if date is before another date
 */
export const isDateBefore = (
    date: string | Date | null | undefined,
    compareDate: string | Date | null | undefined
): boolean => {
    return compareDates(date, compareDate) < 0
}

/**
 * Check if date is after another date
 */
export const isDateAfter = (
    date: string | Date | null | undefined,
    compareDate: string | Date | null | undefined
): boolean => {
    return compareDates(date, compareDate) > 0
}
