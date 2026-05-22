/**
 * Constants barrel export
 * Centralized exports for all application constants
 */

export {
    CURRENCY_CONFIG,
    formatCurrency,
    formatCurrencyWithCode,
    parseCurrency,
} from './currency'

export {
    DATE_FORMATS,
    getDateFormats,
    formatDisplayDate,
    formatInputDate,
    formatApiDate,
    formatApiDatetime,
    parseDate,
    parseApiDate,
    formatDateRange,
    getTodayInputFormat,
    getTodayApiFormat,
} from './date'

export {
    COMMON_SECTIONS,
    FIRE_SECTIONS,
    ENGINEERING_SECTIONS,
    FALLBACK_SECTIONS,
    PARENT_KEYWORDS,
    SPECIAL_KEYWORDS,
} from './sectionNames'

export type {
    CommonSection,
    FireSection,
    EngineeringSection,
    FallbackSection,
    AllSections,
} from './sectionNames'

export {
    API_STATUS_CODES,
    API_ENDPOINTS,
    API_HEADERS,
    API_TIMEOUTS,
    INFO_REQUIRED,
    TRANSACTION_CODES,
    ROLE_CODES,
    CALC_STEPS,
    PRODUCT_TYPES,
    API_ERROR_MESSAGES,
} from './api'

export type {
    APIStatusCode,
    APIEndpoint,
    TransactionCode,
    RoleCode,
    CalcStep,
    ProductType,
} from './api'
