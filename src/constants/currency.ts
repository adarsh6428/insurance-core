/**
 * Currency Configuration
 * Centralized currency settings for the entire application
 * Supports locale-based formatting and multi-currency display
 */
import i18next from 'i18next'

// =============================================================================
// Types
// =============================================================================

export interface CurrencyConfig {
    code: string
    symbol: string
    name: string
    locale: string
    decimalPlaces: number
    symbolPosition: 'before' | 'after'
}

export interface CurrencyOption {
    value: string
    label: string
}

// =============================================================================
// Currency Registry - Single Source of Truth
// =============================================================================

/**
 * Comprehensive currency configuration registry
 * Add new currencies here - all formatting functions will automatically support them
 */
const CURRENCY_REGISTRY: Record<string, CurrencyConfig> = {
    INR: {
        code: 'INR',
        symbol: '₹',
        name: 'Indian Rupee',
        locale: 'en-IN',
        decimalPlaces: 2,
        symbolPosition: 'before',
    },
    USD: {
        code: 'USD',
        symbol: '$',
        name: 'US Dollar',
        locale: 'en-US',
        decimalPlaces: 2,
        symbolPosition: 'before',
    },
    EUR: {
        code: 'EUR',
        symbol: '€',
        name: 'Euro',
        locale: 'de-DE',
        decimalPlaces: 2,
        symbolPosition: 'before',
    },
    GBP: {
        code: 'GBP',
        symbol: '£',
        name: 'British Pound',
        locale: 'en-GB',
        decimalPlaces: 2,
        symbolPosition: 'before',
    },
    AED: {
        code: 'AED',
        symbol: 'د.إ',
        name: 'UAE Dirham',
        locale: 'ar-AE',
        decimalPlaces: 2,
        symbolPosition: 'after',
    },
    SGD: {
        code: 'SGD',
        symbol: 'S$',
        name: 'Singapore Dollar',
        locale: 'en-SG',
        decimalPlaces: 2,
        symbolPosition: 'before',
    },
    JPY: {
        code: 'JPY',
        symbol: '¥',
        name: 'Japanese Yen',
        locale: 'ja-JP',
        decimalPlaces: 0, // JPY has no decimal places
        symbolPosition: 'before',
    },
    AUD: {
        code: 'AUD',
        symbol: 'A$',
        name: 'Australian Dollar',
        locale: 'en-AU',
        decimalPlaces: 2,
        symbolPosition: 'before',
    },
    CAD: {
        code: 'CAD',
        symbol: 'C$',
        name: 'Canadian Dollar',
        locale: 'en-CA',
        decimalPlaces: 2,
        symbolPosition: 'before',
    },
    CHF: {
        code: 'CHF',
        symbol: 'CHF',
        name: 'Swiss Franc',
        locale: 'de-CH',
        decimalPlaces: 2,
        symbolPosition: 'before',
    },
}

// Default/base currency for the application
const DEFAULT_CURRENCY_CODE = 'INR'

// =============================================================================
// Exports - Backward Compatible
// =============================================================================

/** Base currency config (INR for India) - backward compatible */
export const CURRENCY_CONFIG = CURRENCY_REGISTRY[DEFAULT_CURRENCY_CODE]

/** Currency options for dropdowns - derived from registry */
export const CURRENCY_OPTIONS: CurrencyOption[] = Object.values(
    CURRENCY_REGISTRY
).map((config) => ({
    value: config.code,
    label: `${config.code} - ${config.name}`,
}))

// =============================================================================
// Currency Helpers
// =============================================================================

/**
 * Get currency configuration by code
 * @param code - Currency code (e.g., 'INR', 'USD')
 * @returns Currency configuration, defaults to INR if not found
 */
export const getCurrencyConfig = (code?: string | null): CurrencyConfig => {
    if (!code) return CURRENCY_REGISTRY[DEFAULT_CURRENCY_CODE]
    const upperCode = code.toUpperCase()
    return (
        CURRENCY_REGISTRY[upperCode] || CURRENCY_REGISTRY[DEFAULT_CURRENCY_CODE]
    )
}

/**
 * Get currency symbol by code
 * @param code - Currency code
 * @returns Currency symbol
 */
export const getCurrencySymbol = (code?: string | null): string => {
    return getCurrencyConfig(code).symbol
}

/**
 * Check if a currency code is supported
 * @param code - Currency code to check
 * @returns true if supported
 */
export const isSupportedCurrency = (code: string): boolean => {
    return code.toUpperCase() in CURRENCY_REGISTRY
}

// =============================================================================
// Locale Configuration (for app's default currency based on language)
// =============================================================================

const LOCALE_CONFIG: Record<
    string,
    { locale: string; symbol: string; symbolPosition: 'before' | 'after' }
> = {
    en: { locale: 'en-IN', symbol: '₹', symbolPosition: 'before' },
    hi: { locale: 'hi-IN', symbol: '₹', symbolPosition: 'before' },
    ta: { locale: 'ta-IN', symbol: '₹', symbolPosition: 'before' },
    te: { locale: 'te-IN', symbol: '₹', symbolPosition: 'before' },
    bn: { locale: 'bn-IN', symbol: '₹', symbolPosition: 'before' },
    mr: { locale: 'mr-IN', symbol: '₹', symbolPosition: 'before' },
    ar: { locale: 'ar-SA', symbol: 'ر.هـ', symbolPosition: 'after' },
}

/**
 * Get the current locale config based on selected language
 */
const getCurrentLocaleConfig = () => {
    const lang = i18next.language?.split('-')[0] || 'en'
    return LOCALE_CONFIG[lang] || LOCALE_CONFIG.en
}

/**
 * Get the current currency symbol based on selected language
 */
export const getCurrentCurrencySymbol = (): string => {
    return getCurrentLocaleConfig().symbol
}

// =============================================================================
// Formatting Functions
// =============================================================================

/**
 * Format number with symbol based on position
 */
const formatWithSymbol = (
    formatted: string,
    symbol: string,
    position: 'before' | 'after'
): string => {
    return position === 'before'
        ? `${symbol}${formatted}`
        : `${formatted}${symbol}`
}

/**
 * Format amount with the app's default currency symbol
 * Uses locale-based formatting based on current language
 * @param amount - The numeric amount to format (can be number or string)
 * @param showSymbol - Whether to show currency symbol (default: true)
 * @param minDecimals - Minimum decimal places (default: 0)
 * @returns Formatted currency string
 */
export const formatCurrency = (
    amount: number | string,
    showSymbol: boolean = true,
    minDecimals: number = 0
): string => {
    const numAmount =
        typeof amount === 'string' ? parseFloat(amount) || 0 : amount
    const config = getCurrentLocaleConfig()

    if (!Number.isFinite(numAmount)) {
        return showSymbol
            ? formatWithSymbol('0', config.symbol, config.symbolPosition)
            : '0'
    }

    const formatted = numAmount.toLocaleString(config.locale, {
        minimumFractionDigits: minDecimals,
        maximumFractionDigits: CURRENCY_CONFIG.decimalPlaces,
    })

    return showSymbol
        ? formatWithSymbol(formatted, config.symbol, config.symbolPosition)
        : formatted
}

/**
 * Format amount with a specific currency code
 * Uses the currency's native locale and formatting rules
 * @param amount - The numeric amount to format
 * @param currencyCode - Currency code (e.g., 'INR', 'USD'). Defaults to INR
 * @param showSymbol - Whether to show currency symbol (default: true)
 * @param decimalPlaces - Override decimal places (uses currency default if not specified)
 * @returns Formatted currency string
 */
export const formatCurrencyByCode = (
    amount: number | string | null | undefined,
    currencyCode?: string | null,
    showSymbol: boolean = true,
    decimalPlaces?: number
): string => {
    const numAmount =
        typeof amount === 'string' ? parseFloat(amount) || 0 : (amount ?? 0)
    const config = getCurrencyConfig(currencyCode)
    const decimals = decimalPlaces ?? config.decimalPlaces

    if (!Number.isFinite(numAmount)) {
        return showSymbol
            ? formatWithSymbol('0', config.symbol, config.symbolPosition)
            : '0'
    }

    const formatted = numAmount.toLocaleString(config.locale, {
        minimumFractionDigits: 0,
        maximumFractionDigits: decimals,
    })

    return showSymbol
        ? formatWithSymbol(formatted, config.symbol, config.symbolPosition)
        : formatted
}

/**
 * Format amount with full currency code prefix
 * @param amount - The numeric amount to format
 * @param currencyCode - Optional currency code (defaults to INR)
 * @returns Formatted currency string with code (e.g., "INR ₹ 1,00,000")
 */
export const formatCurrencyWithCode = (
    amount: number,
    currencyCode?: string
): string => {
    const config = getCurrencyConfig(currencyCode)
    return `${config.code} ${formatCurrencyByCode(amount, currencyCode, true)}`
}

/**
 * Parse currency string to number
 * Handles various currency symbols
 * @param value - The currency string to parse
 * @param currencyCode - Optional currency code for specific symbol handling
 * @returns Numeric value
 */
export const parseCurrency = (value: string, currencyCode?: string): number => {
    const config = getCurrencyConfig(currencyCode)
    const currentSymbol = getCurrentCurrencySymbol()

    // Build regex to remove all known symbols
    const symbolsToRemove = [
        config.symbol,
        currentSymbol,
        CURRENCY_CONFIG.symbol,
        'ر.هـ', // Arabic
    ]

    let cleaned = value
    symbolsToRemove.forEach((symbol) => {
        cleaned = cleaned.replace(
            new RegExp(symbol.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'),
            ''
        )
    })

    // Remove commas, spaces, and currency codes
    cleaned = cleaned
        .replace(/[A-Z]{3}/g, '') // Remove 3-letter currency codes
        .replace(/,/g, '')
        .replace(/\s/g, '')
        .trim()

    return parseFloat(cleaned) || 0
}

/**
 * Format amount with short abbreviations (K, L, Cr for INR; K, M, B for others)
 * Uses i18n for abbreviation translations
 * @param amount - The numeric amount to format
 * @param currencyCode - Optional currency code (defaults to INR)
 * @returns Formatted short currency string
 */
export const formatCurrencyShort = (
    amount: number | string,
    currencyCode?: string
): string => {
    const numAmount =
        typeof amount === 'string' ? parseFloat(amount) || 0 : amount
    const config = getCurrencyConfig(currencyCode)
    const isIndianFormat = config.code === 'INR'

    if (!Number.isFinite(numAmount) || numAmount < 0) {
        return formatWithSymbol('0', config.symbol, config.symbolPosition)
    }

    let formattedValue: string

    if (isIndianFormat) {
        // Indian numbering: Lakhs and Crores
        const crore =
            i18next.t('currency.crore', { defaultValue: 'Cr' }) || 'Cr'
        const lakh = i18next.t('currency.lakh', { defaultValue: 'L' }) || 'L'
        const thousand =
            i18next.t('currency.thousand', { defaultValue: 'K' }) || 'K'

        if (numAmount >= 10000000) {
            const val = numAmount / 10000000
            formattedValue = `${val % 1 === 0 ? val.toFixed(0) : val.toFixed(1)}${crore}`
        } else if (numAmount >= 100000) {
            const val = numAmount / 100000
            formattedValue = `${val % 1 === 0 ? val.toFixed(0) : val.toFixed(1)}${lakh}`
        } else if (numAmount >= 1000) {
            const val = numAmount / 1000
            formattedValue = `${val % 1 === 0 ? val.toFixed(0) : val.toFixed(1)}${thousand}`
        } else {
            formattedValue = numAmount.toFixed(0)
        }
    } else {
        // Western numbering: Thousands, Millions, Billions
        if (numAmount >= 1000000000) {
            formattedValue = `${(numAmount / 1000000000).toFixed(1)}B`
        } else if (numAmount >= 1000000) {
            formattedValue = `${(numAmount / 1000000).toFixed(1)}M`
        } else if (numAmount >= 1000) {
            formattedValue = `${(numAmount / 1000).toFixed(1)}K`
        } else {
            formattedValue = numAmount.toFixed(0)
        }
    }

    return formatWithSymbol(
        formattedValue,
        config.symbol,
        config.symbolPosition
    )
}

// =============================================================================
// Number to Words Conversion (Indian Numbering System)
// =============================================================================

const ONES = [
    '',
    'One',
    'Two',
    'Three',
    'Four',
    'Five',
    'Six',
    'Seven',
    'Eight',
    'Nine',
    'Ten',
    'Eleven',
    'Twelve',
    'Thirteen',
    'Fourteen',
    'Fifteen',
    'Sixteen',
    'Seventeen',
    'Eighteen',
    'Nineteen',
]

const TENS = [
    '',
    '',
    'Twenty',
    'Thirty',
    'Forty',
    'Fifty',
    'Sixty',
    'Seventy',
    'Eighty',
    'Ninety',
]

/**
 * Convert a number (0-99) to words
 */
function twoDigitToWords(num: number): string {
    if (num < 20) return ONES[num]
    const ten = Math.floor(num / 10)
    const one = num % 10
    return TENS[ten] + (one ? ' ' + ONES[one] : '')
}

/**
 * Convert a large number to words (for crore counts that can exceed 99)
 * Uses western thousands grouping since crore count itself doesn't use lakhs/crores
 */
function largeNumberToWords(num: number): string {
    if (num === 0) return ''
    if (num < 100) return twoDigitToWords(num)
    if (num < 1000) return threeDigitToWords(num)

    const thousands = Math.floor(num / 1000)
    const remainder = num % 1000
    let result = threeDigitToWords(thousands) + ' Thousand'
    if (remainder > 0) {
        result += ' ' + threeDigitToWords(remainder)
    }
    return result
}

/**
 * Convert a number (0-999) to words
 */
function threeDigitToWords(num: number): string {
    if (num === 0) return ''
    if (num < 100) return twoDigitToWords(num)
    const hundred = Math.floor(num / 100)
    const remainder = num % 100
    return (
        ONES[hundred] +
        ' Hundred' +
        (remainder ? ' ' + twoDigitToWords(remainder) : '')
    )
}

/**
 * Convert number to words using Indian numbering system
 * Supports Crore, Lakh, Thousand, Hundred
 *
 * @param amount - Number to convert (supports up to 99,99,99,99,999)
 * @param currencyCode - Optional currency code for suffix (e.g., 'INR' adds 'Rupees')
 * @returns Number in words
 *
 * @example
 * convertNumberToWords(12345) // "Twelve Thousand Three Hundred Forty Five"
 * convertNumberToWords(1234567, 'INR') // "Twelve Lakh Thirty Four Thousand Five Hundred Sixty Seven Rupees Only"
 * convertNumberToWords(10000000) // "One Crore"
 */
export function convertNumberToWords(
    amount: number | string,
    currencyCode?: string
): string {
    const num = typeof amount === 'string' ? parseFloat(amount) : amount

    if (!Number.isFinite(num) || num < 0) {
        return 'Zero'
    }

    if (num === 0) {
        return currencyCode === 'INR' ? 'Zero Rupees Only' : 'Zero'
    }

    // Handle decimals (paise for INR)
    const intPart = Math.floor(num)
    const decPart = Math.round((num - intPart) * 100)

    let words = ''

    // Indian numbering: Crore, Lakh, Thousand, Hundred
    const crore = Math.floor(intPart / 10000000)
    const lakh = Math.floor((intPart % 10000000) / 100000)
    const thousand = Math.floor((intPart % 100000) / 1000)
    const hundred = intPart % 1000

    if (crore > 0) {
        words += largeNumberToWords(crore) + ' Crore '
    }
    if (lakh > 0) {
        words += twoDigitToWords(lakh) + ' Lakh '
    }
    if (thousand > 0) {
        words += twoDigitToWords(thousand) + ' Thousand '
    }
    if (hundred > 0) {
        words += threeDigitToWords(hundred)
    }

    words = words.trim()

    // Add currency suffix
    if (currencyCode === 'INR') {
        words += ' Rupees'
        if (decPart > 0) {
            words += ' and ' + twoDigitToWords(decPart) + ' Paise'
        }
        words += ' Only'
    }

    return words || 'Zero'
}

/**
 * Convert number to words using Western numbering system
 * Supports Billion, Million, Thousand
 *
 * @param amount - Number to convert
 * @param currencyCode - Optional currency code for suffix
 * @returns Number in words
 */
export function convertNumberToWordsWestern(
    amount: number | string,
    currencyCode?: string
): string {
    const num = typeof amount === 'string' ? parseFloat(amount) : amount

    if (!Number.isFinite(num) || num < 0) {
        return 'Zero'
    }

    if (num === 0) {
        return currencyCode
            ? `Zero ${getCurrencyConfig(currencyCode).name}s Only`
            : 'Zero'
    }

    const intPart = Math.floor(num)
    let words = ''

    const billion = Math.floor(intPart / 1000000000)
    const million = Math.floor((intPart % 1000000000) / 1000000)
    const thousand = Math.floor((intPart % 1000000) / 1000)
    const hundred = intPart % 1000

    if (billion > 0) {
        words += threeDigitToWords(billion) + ' Billion '
    }
    if (million > 0) {
        words += threeDigitToWords(million) + ' Million '
    }
    if (thousand > 0) {
        words += threeDigitToWords(thousand) + ' Thousand '
    }
    if (hundred > 0) {
        words += threeDigitToWords(hundred)
    }

    words = words.trim()

    if (currencyCode) {
        const config = getCurrencyConfig(currencyCode)
        words += ` ${config.name}${intPart !== 1 ? 's' : ''} Only`
    }

    return words || 'Zero'
}
