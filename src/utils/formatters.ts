/**
 * Centralized Preference-Aware Formatters
 *
 * Provides formatting utilities that respect user preferences from uiPreferencesStore.
 * Use these formatters for consistent currency/number and date display across the application.
 */
import {
    useUIPreferencesStore,
    type DateFormat,
} from '@/store/uiPreferencesStore'
import { formatCurrencyByCode } from '@/constants/currency'

// =============================================================================
// Date Formatting Core
// =============================================================================

const MONTH_NAMES = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
]

/**
 * Format a date according to a specific date format
 * This is the core function used by all date formatting utilities
 *
 * @param date - Date object to format
 * @param dateFormat - Format pattern to use
 * @param options - Additional formatting options
 * @returns Formatted date string
 */
export function formatDateByPreference(
    date: Date,
    dateFormat: DateFormat,
    options?: { shortYear?: boolean }
): string {
    const day = date.getDate().toString().padStart(2, '0')
    const month = (date.getMonth() + 1).toString().padStart(2, '0')
    const year = options?.shortYear
        ? date.getFullYear().toString().slice(-2)
        : date.getFullYear().toString()
    const monthShort = MONTH_NAMES[date.getMonth()]

    switch (dateFormat) {
        case 'MM/DD/YYYY':
            return `${month}/${day}/${year}`
        case 'YYYY-MM-DD':
            return `${date.getFullYear()}-${month}-${day}`
        case 'DD-MMM-YYYY':
            return `${day}-${monthShort}-${year}`
        case 'DD/MM/YYYY':
        default:
            return `${day}/${month}/${year}`
    }
}

/**
 * Format amount using user's currency preferences (non-reactive)
 * Use this in non-component contexts (event handlers, utility functions)
 *
 * @param amount - The numeric amount to format
 * @returns Formatted currency string based on user preferences
 */
export function formatAmount(
    amount: number | string | null | undefined
): string {
    const { currency, showCurrencySymbol, decimalPlaces } =
        useUIPreferencesStore.getState().preferences
    return formatCurrencyByCode(
        amount,
        currency,
        showCurrencySymbol,
        decimalPlaces
    )
}

/**
 * Hook for reactive currency formatting
 * Use this in React components for automatic re-render on preference changes
 *
 * @returns Formatter function that uses current preferences
 *
 * @example
 * const formatAmount = useFormatAmount()
 * return <span>{formatAmount(1234.56)}</span>
 */
export function useFormatAmount(): (
    amount: number | string | null | undefined
) => string {
    const currency = useUIPreferencesStore((s) => s.preferences.currency)
    const showSymbol = useUIPreferencesStore(
        (s) => s.preferences.showCurrencySymbol
    )
    const decimals = useUIPreferencesStore((s) => s.preferences.decimalPlaces)

    return (amount: number | string | null | undefined) =>
        formatCurrencyByCode(amount, currency, showSymbol, decimals)
}

/**
 * Hook for getting currency display info
 * Useful when you need symbol/code separately from the formatted value
 *
 * @returns Object with currency code, symbol visibility, and decimal places
 */
export function useCurrencyPreferences(): {
    currency: string
    showCurrencySymbol: boolean
    decimalPlaces: number
} {
    const currency = useUIPreferencesStore((s) => s.preferences.currency)
    const showCurrencySymbol = useUIPreferencesStore(
        (s) => s.preferences.showCurrencySymbol
    )
    const decimalPlaces = useUIPreferencesStore(
        (s) => s.preferences.decimalPlaces
    )

    return { currency, showCurrencySymbol, decimalPlaces }
}

// =============================================================================
// Date Formatting
// =============================================================================

/**
 * Format date using user's date format preference (non-reactive)
 * Use this in non-component contexts (event handlers, utility functions)
 *
 * @param date - Date to format (string, Date object, or null/undefined)
 * @param options - Formatting options
 * @returns Formatted date string based on user preferences
 */
export function formatDate(
    date: string | Date | null | undefined,
    options?: { shortYear?: boolean }
): string {
    if (!date) return '-'

    const dateObj = typeof date === 'string' ? new Date(date) : date
    if (isNaN(dateObj.getTime())) return '-'

    const dateFormat = useUIPreferencesStore.getState().preferences.dateFormat
    return formatDateByPreference(dateObj, dateFormat, options)
}

/**
 * Hook for reactive date formatting
 * Use this in React components for automatic re-render on preference changes
 *
 * @returns Formatter function that uses current date format preference
 *
 * @example
 * const formatDate = useFormatDate()
 * return <span>{formatDate(receipt.date)}</span>
 */
export function useFormatDate(): (
    date: string | Date | null | undefined,
    options?: { shortYear?: boolean }
) => string {
    const dateFormat = useUIPreferencesStore((s) => s.preferences.dateFormat)

    return (
        date: string | Date | null | undefined,
        options?: { shortYear?: boolean }
    ) => {
        if (!date) return '-'
        const dateObj = typeof date === 'string' ? new Date(date) : date
        if (isNaN(dateObj.getTime())) return '-'
        return formatDateByPreference(dateObj, dateFormat, options)
    }
}

/**
 * Format date + time using Intl.DateTimeFormat
 * Use this when you need both date and time in a locale-aware format.
 *
 * @param date - Date to format (string, Date object, or null/undefined)
 * @returns Formatted date-time string (e.g. "25 Mar 2026, 02:30 pm")
 */
export function formatDateTime(date: string | Date | null | undefined): string {
    if (!date) return '-'

    const dateObj = typeof date === 'string' ? new Date(date) : date
    if (isNaN(dateObj.getTime())) return '-'

    return new Intl.DateTimeFormat(undefined, {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    }).format(dateObj)
}

/**
 * Hook for getting date format preference
 * Useful when you need the format string directly
 *
 * @returns The user's date format preference
 */
export function useDateFormatPreference(): DateFormat {
    return useUIPreferencesStore((s) => s.preferences.dateFormat)
}
