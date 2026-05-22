/**
 * Utility Functions Barrel Export
 *
 * Central export point for all utility functions.
 * Import from '@/utils' instead of individual files.
 */

// API utilities
export {
    validateAPIResponse,
    extractValidationErrors,
    isSuccessResponse,
    getErrorMessage,
    parseAPIMessages,
    hasMessageType,
    getMessagesByType,
    extractApiErrorMessages,
    type APIResponse,
    type APIResponseMessage,
    type ParsedAPIMessage,
} from './apiUtils'

// Validation result utilities (shared across quote, endorsement, STP)
export {
    isValidationPassed,
    getValidationErrors,
    hasValidationErrors,
    getFailedRuleGroups,
    type ValidationError,
} from './validationResultUtils'

// JSON utilities
export {
    safeJsonParse,
    safeJsonStringify,
    parseJsonAs,
    jsonClone,
    isValidJson,
} from './jsonUtils'

// Field type utilities
export {
    isYesValue,
    isNoValue,
    isYesNoField,
    isCurrencyField,
    hasRupeePrefix,
    isDateField,
    isDateRangeField,
    isNumberField,
    getFieldTypeFlags,
    type FieldTypeFlags,
} from './fieldTypeUtils'

// Sorting utilities
export {
    sortBySequence,
    sortByNumber,
    sortByString,
    sortByDate,
    createComparator,
    sortByMultiple,
} from './sortingUtils'

// Data transformation utilities
export {
    cleanRecord,
    filterEmptyRecords,
    pick,
    omit,
    groupBy,
    mapKeys,
    flattenObject,
    arrayToObject,
} from './dataTransformUtils'

// Logger
export { logger, default as log } from './logger'

// Encryption (AES-GCM)
export { encrypt, decrypt, encryptId, decryptId } from './encryption'

// Secure Storage (AES-encrypted session/local storage)
export {
    setSecureSessionItem,
    getSecureSessionItem,
    removeSecureSessionItem,
    clearSecureSession,
    setSecureLocalItem,
    getSecureLocalItem,
    removeSecureLocalItem,
    clearSecureLocal,
    isEncrypted,
    getDecryptedStorageData,
    SECURE_STORAGE_KEYS,
} from './secureStorage'

// Color utilities
export {
    hexToRgb,
    hexToRgbObject,
    applyColorsToRoot,
    hexToHSL,
    hslToHex,
    isValidHex,
    normalizeHex,
    generateColorShades,
    getContrastColor,
    hasGoodLightContrast,
    hasGoodDarkContrast,
    PRESET_COLORS,
    type ColorShades,
} from './colorUtils'

// API client
export { default as apiClient, getApiBaseUrl } from './apiClient'

// Request deduplication
export {
    deduplicateRequest,
    generateCacheKey,
    withDeduplication,
    clearCachedRequest,
    clearAllCachedRequests,
} from './requestDeduplication'

// Export utilities
export {
    exportToCsv,
    exportToExcel,
    createColumnsFromData,
    useExport,
    type ExportColumn,
    type ExportOptions,
} from './exportUtils'

// File conversion utilities
export { convertFileToBase64 } from './convertFileToBase64'

// Web Vitals monitoring
export {
    initWebVitals,
    onWebVitals,
    consoleReporter,
    createAnalyticsReporter,
    getCollectedMetrics,
    getPerformanceSummary,
    type MetricName,
    type WebVitalsMetric,
    type ReportHandler,
} from './webVitals'
