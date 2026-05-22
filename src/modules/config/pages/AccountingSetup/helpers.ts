/**
 * Accounting Config Helper Functions
 */

import { getSelectedConfig } from '@/utils/apiClient'

/**
 * Check if the current user can modify a row based on regcode/companycode
 * Case-insensitive comparison
 * - Regcode must always match
 * - Companycode is only checked if BOTH row and config have a value
 */
export const canModifyRow = (row: {
    regcode?: string
    companycode?: string
}): boolean => {
    const config = getSelectedConfig()
    const rowReg = (row.regcode || '').toUpperCase().trim()
    const configReg = (config.regcode || '').toUpperCase().trim()

    // Regcode must always match
    if (rowReg !== configReg) return false

    // Only check companycode if BOTH have a value
    const rowComp = (row.companycode || '').toUpperCase().trim()
    const configComp = (config.companycode || '').toUpperCase().trim()

    if (rowComp && configComp) {
        return rowComp === configComp
    }

    // If either is missing, regcode match is sufficient
    return true
}

/**
 * Sanitize data before sending to API
 * - Converts empty strings to null for JSONB fields (metadata, etc.)
 * - scenariodata: empty string becomes '[]' (empty array)
 * - Prevents "invalid input syntax for type json" errors
 */
export const sanitizeForApi = <T extends Record<string, unknown>>(
    data: T
): T => {
    const result = { ...data }

    // JSONB fields that should be null when empty
    const nullableJsonbFields = ['metadata', 'filterconfig', 'ruleconfig']
    for (const field of nullableJsonbFields) {
        if (field in result && result[field] === '') {
            ;(result as Record<string, unknown>)[field] = null
        }
    }

    // scenariodata: should be '[]' (empty array) when empty, not null
    if (
        'scenariodata' in result &&
        (result.scenariodata === '' || result.scenariodata === null)
    ) {
        ;(result as Record<string, unknown>).scenariodata = '[]'
    }

    return result
}

/**
 * Parse scenariodata which can be a JSON string or array
 */
export const parseScenarioData = (scenariodata: unknown): unknown[][] => {
    if (!scenariodata) return []
    if (Array.isArray(scenariodata)) return scenariodata
    if (typeof scenariodata === 'string') {
        try {
            const parsed = JSON.parse(scenariodata)
            return Array.isArray(parsed) ? parsed : []
        } catch {
            return []
        }
    }
    return []
}
