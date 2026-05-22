/**
 * Master Keyword Service
 * Fetches keyword values from GetMasterKeywordValues API
 * Used for dynamic dropdown options like PAYMENTMETHOD, BANKNAME, etc.
 */

import apiClient, { getSelectedConfig } from '@/utils/apiClient'
import { API_ENDPOINTS } from '@/constants/api'
import { validateAPIResponse, sortByNumber } from '@/utils'

// ===== Types =====

/**
 * Request body for GetMasterKeywordValues API
 */
export interface MasterKeywordValuesRequest {
    companycode?: string
    prioritisekeysifexist?: string[]
    groupprioritykeys?: string[]
    keywordnames: string[]
}

// ===== Request Builder =====

const DEFAULT_PRIORITY_KEYS = ['RegCode', 'COMPANYCODE']

/**
 * Build request body for GetMasterKeywordValues API
 * Uses prioritisekeysifexist for single keyword, groupprioritykeys for multiple
 *
 * @param keywordNames - Array of keyword names to fetch
 * @param priorityKeys - Priority keys (default: RegCode, COMPANYCODE)
 * @param includeCompanyCode - Whether to include companycode in request (default: true)
 */
export function buildKeywordValuesRequest(
    keywordNames: string[],
    priorityKeys: string[] = DEFAULT_PRIORITY_KEYS,
    includeCompanyCode: boolean = true
): MasterKeywordValuesRequest {
    const base: MasterKeywordValuesRequest = {
        keywordnames: keywordNames,
    }

    if (includeCompanyCode) {
        base.companycode = getSelectedConfig().companycode
    }

    // Single keyword uses prioritisekeysifexist, multiple uses groupprioritykeys
    if (keywordNames.length === 1) {
        base.prioritisekeysifexist = priorityKeys
    } else {
        base.groupprioritykeys = priorityKeys
    }

    return base
}

/**
 * Individual keyword value from API response
 */
export interface MasterKeywordValue {
    id?: number
    keyword: string
    keywordvalue: string
    keyworddisplay: string
    keyworddescription?: string
    status?: string
    keyvalsequence?: number
    displaysequence?: number | null
    defaultselected?: boolean
    metadata?: string // JSON string that may contain themecode, color, variant, etc.
    regcode?: string
    companycode?: string
}

/**
 * Normalized dropdown option
 */
export interface KeywordOption {
    id?: number
    value: string
    label: string
    description?: string
    status?: string
    regcode?: string
    companycode?: string
    sequence: number
    isDefault: boolean
    color?: string // Custom hex text color from metadata
    backgroundColor?: string // Custom hex background color from metadata
    variant?: string // Fallback variant name (success, danger, etc.)
    icon?: string // Icon name/path from metadata
    metadata?: Record<string, unknown>
}

/**
 * Result grouped by keyword
 */
export type KeywordOptionsMap = Record<string, KeywordOption[]>

/**
 * List of core keywords loaded on app initialization
 */
export const CORE_KEYWORDS = [
    'MARITALSTATUS',
    'KIDSBELOW16',
    'GENDER',
    'TITLE',
    'OCCUPATION',
    'EDUCATION',
    'TAXSTATUS',
    'SOURCEOFFUNDS',
    'RELATIONSHIP',
    'IDENTIFICATIONTYPE',
    'KYCSTATUS',
    'PROSPECTTYPE',
    'RECEIPTPURPOSE',
    'PAYMENTMETHOD',
    'INSTRUMENTTYPE',
    'RECEIPTSOURCE',
    'CURRENCY',
    'PAYERTYPE',
    'QUOTATIONSTATUS',
    'POLICYSTATUS',
    'RECEIPTSTATUS',
    'CLAIMSTATUS',
    'SERVICEREQUESTSTATUS',
    'ACCOUNTINGGROUP',
    'TRANSACTIONTYPE',
    'LOB',
    'SUBLOB',
    'PROGRESSTYPE', // Used in quote wizard
    'YESNO',
    'FREQUENCY',
    'VOYAGETYPE',
    'MODEOFTRANSIT',
    'INCOTERMS',
    'BASISOFVALUATION',
    'SERVICETYPE',
    'SRACTION',
    'EFTMETHOD',
]

// ===== Theme Color Mapping =====

/**
 * Map theme codes to colors for badges
 * These match common status theme codes in the database
 */
const THEME_COLOR_MAP: Record<
    string,
    { color: string; backgroundColor: string; variant: string }
> = {
    // Success/Active states
    SUCCESS: {
        color: '#059669',
        backgroundColor: '#d1fae5',
        variant: 'success',
    },
    ACTIVE: {
        color: '#059669',
        backgroundColor: '#d1fae5',
        variant: 'success',
    },
    APPROVED: {
        color: '#059669',
        backgroundColor: '#d1fae5',
        variant: 'success',
    },
    COMPLETED: {
        color: '#059669',
        backgroundColor: '#d1fae5',
        variant: 'success',
    },

    // Warning/Pending states
    WARNING: {
        color: '#d97706',
        backgroundColor: '#fef3c7',
        variant: 'warning',
    },
    PENDING: {
        color: '#d97706',
        backgroundColor: '#fef3c7',
        variant: 'warning',
    },
    IN_PROGRESS: {
        color: '#d97706',
        backgroundColor: '#fef3c7',
        variant: 'warning',
    },

    // Error/Danger states
    DANGER: { color: '#dc2626', backgroundColor: '#fee2e2', variant: 'danger' },
    ERROR: { color: '#dc2626', backgroundColor: '#fee2e2', variant: 'danger' },
    REJECTED: {
        color: '#dc2626',
        backgroundColor: '#fee2e2',
        variant: 'danger',
    },
    CANCELLED: {
        color: '#dc2626',
        backgroundColor: '#fee2e2',
        variant: 'danger',
    },
    FAILED: { color: '#dc2626', backgroundColor: '#fee2e2', variant: 'danger' },

    // Info states
    INFO: { color: '#0284c7', backgroundColor: '#e0f2fe', variant: 'info' },
    SUBMITTED: {
        color: '#0284c7',
        backgroundColor: '#e0f2fe',
        variant: 'info',
    },
    ISSUED: { color: '#0284c7', backgroundColor: '#e0f2fe', variant: 'info' },

    // Default/Neutral states
    DEFAULT: {
        color: '#64748b',
        backgroundColor: '#f1f5f9',
        variant: 'default',
    },
    DRAFT: { color: '#64748b', backgroundColor: '#f1f5f9', variant: 'default' },
    INACTIVE: {
        color: '#64748b',
        backgroundColor: '#f1f5f9',
        variant: 'default',
    },

    // Primary states
    PRIMARY: {
        color: '#2563eb',
        backgroundColor: '#dbeafe',
        variant: 'primary',
    },

    // Secondary states
    SECONDARY: {
        color: '#7c3aed',
        backgroundColor: '#ede9fe',
        variant: 'secondary',
    },
}

/**
 * Get colors from theme code
 */
function getColorsFromTheme(themecode?: string): {
    color?: string
    backgroundColor?: string
    variant?: string
} {
    if (!themecode) return {}

    const themeKey = themecode.toUpperCase()
    return THEME_COLOR_MAP[themeKey] || {}
}

// ===== Service Functions =====

/**
 * Fetch values for multiple keywords in a single API call
 * @param keywordNames - Array of keyword names to fetch (e.g., ['PAYMENTMETHOD', 'BANKNAME'])
 * @returns Map of keyword name to array of options
 */
export async function fetchMasterKeywordValues(
    keywordNames: string[]
): Promise<KeywordOptionsMap> {
    if (keywordNames.length === 0) {
        return {}
    }

    const requestBody = buildKeywordValuesRequest(keywordNames)

    const response = await apiClient.post<{
        statusCode: number
        statusMsg?: string
        response: MasterKeywordValue[]
    }>(API_ENDPOINTS.COMMON.GET_MASTER_KEYWORD_VALUES, requestBody)

    const apiData = validateAPIResponse(
        response.data,
        'Failed to fetch master keyword values'
    )

    // Group by keyword and transform to options
    const result: KeywordOptionsMap = {}

    // Initialize empty arrays for all requested keywords
    keywordNames.forEach((kw) => {
        result[kw] = []
    })

    // Process API response
    apiData.forEach((item: MasterKeywordValue) => {
        const keyword = item.keyword
        if (!result[keyword]) {
            result[keyword] = []
        }

        // Parse metadata if present
        let metadata: Record<string, unknown> | undefined
        if (item.metadata) {
            try {
                metadata = JSON.parse(item.metadata)
            } catch {
                // Ignore parse errors
            }
        }

        // Get colors from themecode in metadata if explicit colors aren't provided
        const themecode = metadata?.themecode as string
        const themeColors = getColorsFromTheme(themecode)

        result[keyword].push({
            id: item.id,
            value: item.keywordvalue,
            label: item.keyworddisplay,
            description: item.keyworddescription,
            status: item.status,
            regcode: item.regcode,
            companycode: item.companycode,
            sequence: item.displaysequence ?? item.keyvalsequence ?? 999,
            isDefault: item.defaultselected ?? false,
            // Priority: explicit metadata colors > themecode colors > undefined
            color:
                (metadata?.color as string) ||
                (metadata?.textColor as string) ||
                themeColors.color,
            backgroundColor:
                (metadata?.backgroundColor as string) ||
                (metadata?.bgColor as string) ||
                themeColors.backgroundColor,
            variant:
                (metadata?.variant as string) ||
                (metadata?.statusVariant as string) ||
                themeColors.variant,
            icon: metadata?.icon as string,
            metadata,
        })
    })

    // Sort each keyword's options by sequence
    Object.keys(result).forEach((keyword) => {
        result[keyword] = sortByNumber(result[keyword], 'sequence', 'asc')
    })

    return result
}

/**
 * Get options for a single keyword
 * @param keywordName - Keyword name to fetch
 * @returns Array of options
 */
export async function fetchKeywordOptions(
    keywordName: string
): Promise<KeywordOption[]> {
    const result = await fetchMasterKeywordValues([keywordName])
    return result[keywordName] || []
}

// ===== Upsert / Delete =====

/**
 * Generic upsert item for MasterKeywordValue.
 * Only keyword, keywordvalue, keyworddisplay are required for new entries.
 * Pass id for updates.
 */
export interface UpsertKeywordValueItem {
    id?: number
    keyword: string
    keywordvalue: string
    keyworddisplay: string
    keyworddescription?: string
    keywordvaluedescription?: string
    status?: string
    metadata?: string // JSON string
    displaysequence?: number
    defaultselected?: boolean
    isenum?: boolean
}

/**
 * Upsert (create or update) master keyword values.
 * Accepts an array — backend handles insert vs update based on id presence.
 *
 * @param items - Array of keyword value items to upsert
 * @returns API response with statusCode and statusMsg
 */
export async function upsertMasterKeywordValues(
    items: UpsertKeywordValueItem[]
): Promise<{ statusCode: number; statusMsg: string }> {
    const { companycode } = getSelectedConfig()

    const response = await apiClient.post<{
        statusCode: number
        statusMsg: string
    }>(API_ENDPOINTS.COMMON.UPSERT_MASTER_KEYWORD_VALUE, {
        companycode: companycode || '',
        masterkeywordvaluedtoList: items,
    })

    return response?.data
}

/**
 * Delete master keyword values by IDs.
 *
 * @param keywordIds - Array of keyword value IDs to delete
 * @returns API response with statusCode and statusMsg
 */
export async function deleteMasterKeywordValues(
    keywordIds: number[]
): Promise<{ statusCode: number; statusMsg: string }> {
    const response = await apiClient.post<{
        statusCode: number
        statusMsg: string
    }>(API_ENDPOINTS.COMMON.DELETE_MASTER_KEYWORD_VALUES, {
        keywordid: keywordIds[0] || 0,
        keywordidslist: keywordIds,
    })

    return response?.data
}

export default {
    fetchMasterKeywordValues,
    fetchKeywordOptions,
    upsertMasterKeywordValues,
    deleteMasterKeywordValues,
}
