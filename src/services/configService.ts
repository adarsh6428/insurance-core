/**
 * Configuration Settings Service
 * Fetches configuration settings from GetConfigurationSettingsDetailsOnKeyCategory API
 */
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import apiClient, { getSelectedConfig } from '@/utils/apiClient'
import { CACHE_TIMES, queryKeys } from '@/lib/queryClient'
import { API_ENDPOINTS } from '@/constants/api'

// ============================================================================
// Types
// ============================================================================

/** Configuration setting item from API */
export interface ConfigurationSetting {
    id: number
    keycategory: string
    key: string
    value: string
    description?: string
    addeddate: string
    updateddate?: string
    updatedby?: string
    addedby: string
    isdeleted: boolean
    regcode: string
    filterdataquery?: string
    companycode?: string
}

/** API response structure */
export interface ConfigSettingsResponse {
    statusCode: number
    statusMsg: string
    response: ConfigurationSetting[]
}

// ============================================================================
// API Functions
// ============================================================================

/**
 * Fetch configuration settings by key category
 * @param keycategory - The category of settings to fetch (e.g., 'ReceiptConfig', 'PolicyConfig')
 * @param companycode - Optional company code filter
 */
export const fetchConfigSettings = async (
    keycategory: string,
    companycode?: string
): Promise<ConfigurationSetting[]> => {
    const { companycode: defaultCompanyCode } = getSelectedConfig()
    const cc = companycode || defaultCompanyCode

    const url = `${API_ENDPOINTS.COMMON.GET_CONFIG_SETTINGS}/${keycategory}${cc ? `?companycode=${cc}` : ''}`

    const response = await apiClient.get<ConfigurationSetting[]>(url)

    return response.data
}

/**
 * Get a specific config value by key from settings array
 */
export const getConfigValue = (
    settings: ConfigurationSetting[],
    key: string
): string | undefined => {
    const setting = settings.find((s) => s.key === key && !s.isdeleted)
    return setting?.value
}

/**
 * Get config value as parsed JSON
 */
export const getConfigValueAsJson = <T>(
    settings: ConfigurationSetting[],
    key: string
): T | undefined => {
    const value = getConfigValue(settings, key)
    if (!value) return undefined

    try {
        return JSON.parse(value) as T
    } catch {
        return undefined
    }
}

/**
 * Convert settings array to a key-value map
 */
export const settingsToMap = (
    settings: ConfigurationSetting[]
): Record<string, string> => {
    return settings
        .filter((s) => !s.isdeleted)
        .reduce(
            (acc, setting) => {
                acc[setting.key] = setting.value
                return acc
            },
            {} as Record<string, string>
        )
}

// ============================================================================
// React Query Hooks
// ============================================================================

/**
 * Hook to fetch configuration settings by category
 */
export const useConfigSettings = (
    keycategory: string,
    options?: {
        enabled?: boolean
        companycode?: string
    }
) => {
    return useQuery({
        queryKey: queryKeys.configSettings(keycategory, options?.companycode),
        queryFn: () => fetchConfigSettings(keycategory, options?.companycode),
        enabled: !!keycategory && options?.enabled !== false,
        ...CACHE_TIMES.STATIC,
        select: (data) => ({
            settings: data,
            map: settingsToMap(data),
            getValue: (key: string) => getConfigValue(data, key),
            getValueAsJson: <T>(key: string) =>
                getConfigValueAsJson<T>(data, key),
        }),
    })
}

// ============================================================================
// Updatable Properties Hook
// ============================================================================

/**
 * Updatable property field definition
 */
export interface UpdatableField {
    apikey: string
    modelkey?: string
    uikey: string
    isMandatory: boolean
}

/**
 * Updatable properties configuration
 */
export interface UpdatablePropertiesConfig {
    fetchRule: string[]
    data: Record<string, UpdatableField[] | Record<string, UpdatableField[]>>
}

/**
 * Hook to fetch and use updatable properties for edit forms
 * @param entityType - The entity type (e.g., 'Receipt', 'CashDeposit', 'Credit Line')
 * @param entityState - The current entity state values used to determine editable fields
 * @param options.enabled - Only fetch when in edit mode (default: true)
 */
export const useUpdatableProperties = (
    entityType: 'Receipt' | 'CashDeposit' | 'Credit Line' | 'BankGuarantee',
    entityState: Record<string, string | undefined>,
    options: { enabled?: boolean } = {}
) => {
    const { enabled = true } = options

    // Only fetch UpdatableProperties when in edit mode
    const { data, isLoading } = useQuery({
        queryKey: queryKeys.configSettings('UpdatableProperties'),
        queryFn: () => fetchConfigSettings('UpdatableProperties'),
        staleTime: 5 * 60 * 1000, // 5 minutes for this specific query
        gcTime: 10 * 60 * 1000,
        enabled, // Skip fetch when not in edit mode
        select: (settings) => ({
            settings,
            map: settingsToMap(settings),
            getValue: (key: string) => getConfigValue(settings, key),
            getValueAsJson: <T>(key: string) =>
                getConfigValueAsJson<T>(settings, key),
        }),
    })

    const config = data?.getValueAsJson<UpdatablePropertiesConfig>(entityType)

    /**
     * Get the list of editable fields based on current entity state
     */
    const getEditableFields = (): UpdatableField[] => {
        if (!config) return []

        const { fetchRule, data: configData } = config

        // Navigate through the config based on fetchRule values
        let current: any = configData
        for (const rule of fetchRule) {
            const stateValue = entityState[rule]
            if (!stateValue || !current[stateValue]) {
                return []
            }
            current = current[stateValue]
        }

        // At this point, current should be an array of UpdatableField
        return Array.isArray(current) ? current : []
    }

    const editableFields = getEditableFields()

    /**
     * Check if a specific field is editable by its API key or UI key
     */
    const isFieldEditable = (fieldKey: string): boolean => {
        return editableFields.some(
            (f) =>
                f.apikey === fieldKey ||
                f.uikey === fieldKey ||
                f.modelkey === fieldKey
        )
    }

    /**
     * Check if a field is mandatory when editable
     */
    const isFieldMandatory = (fieldKey: string): boolean => {
        const field = editableFields.find(
            (f) =>
                f.apikey === fieldKey ||
                f.uikey === fieldKey ||
                f.modelkey === fieldKey
        )
        return field?.isMandatory ?? false
    }

    /**
     * Get all editable API keys
     */
    const getEditableApiKeys = (): string[] => {
        return editableFields.map((f) => f.apikey)
    }

    return {
        isLoading,
        config,
        editableFields,
        isFieldEditable,
        isFieldMandatory,
        getEditableApiKeys,
        hasEditableFields: editableFields.length > 0,
    }
}

// ============================================================================
// Upsert & Delete Configuration Settings
// ============================================================================

/** Payload for UpsertConfigurationSetting API */
export interface UpsertConfigurationSettingPayload {
    id?: number
    keycategory: string
    key: string
    value: string
    description?: string
    companycode?: string
}

/**
 * Upsert a configuration setting.
 * When id is provided, it updates; when omitted/0, it inserts.
 */
export async function upsertConfigurationSetting(
    payload: UpsertConfigurationSettingPayload
): Promise<{ statusCode: number; statusMsg: string }> {
    const { companycode } = getSelectedConfig()

    const response = await apiClient.post<{
        statusCode: number
        statusMsg: string
    }>(API_ENDPOINTS.COMMON.UPSERT_CONFIGURATION_SETTING, {
        ...payload,
        companycode: payload.companycode || companycode || '',
    })

    return response?.data
}

/**
 * Delete a configuration setting by id.
 */
export async function deleteConfigurationSetting(
    id: number
): Promise<{ statusCode: number; statusMsg: string }> {
    const response = await apiClient.post<{
        statusCode: number
        statusMsg: string
    }>(API_ENDPOINTS.COMMON.DELETE_CONFIGURATION_SETTING, { id })

    return response?.data
}

/**
 * Mutation hook for upserting configuration settings.
 * Invalidates configSettings queries on success.
 */
export function useUpsertConfigurationSetting() {
    const qc = useQueryClient()

    return useMutation({
        mutationFn: upsertConfigurationSetting,
        onSuccess: () => {
            qc.invalidateQueries({
                predicate: (query) => query.queryKey[0] === 'configSettings',
            })
        },
    })
}

/**
 * Mutation hook for deleting configuration settings.
 * Invalidates configSettings queries on success.
 */
export function useDeleteConfigurationSetting() {
    const qc = useQueryClient()

    return useMutation({
        mutationFn: deleteConfigurationSetting,
        onSuccess: () => {
            qc.invalidateQueries({
                predicate: (query) => query.queryKey[0] === 'configSettings',
            })
        },
    })
}

export default {
    fetchConfigSettings,
    getConfigValue,
    getConfigValueAsJson,
    settingsToMap,
    upsertConfigurationSetting,
    deleteConfigurationSetting,
}
