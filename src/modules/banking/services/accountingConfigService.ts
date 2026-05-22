/**
 * Accounting Configuration Service
 * API functions for managing accounting setup configuration
 *
 * Request/Response structures match backend:
 * - Save: [items] - flat array of save request DTOs
 * - Delete: { ids: [int] } or { <uidfield>: [guid] }
 * - Get: Returns { response: T[] } in GenericAPIResponse
 */

import { API_ENDPOINTS } from '@/constants/api'
import type {
    HouseBankMaster,
    TransactionMaster,
    LedgerMaster,
    AccountingGroupMaster,
    AccountingGroupTransactionMap,
    AccountingRuleMaster,
    AccountingRule,
    AccountingScenarioDependency,
    AccountingScenarioData,
    AccountingScenarioRuleMap,
    AccountingConfigResponse,
} from '@/types/accountingConfig.types'
import apiClient, { getSelectedConfig } from '@/utils/apiClient'

// ===== House Bank Master Service =====

export const houseBankService = {
    /**
     * Get all house bank accounts
     * Backend expects: { ids?, housebankcodes?, paymentmethod?, branchcode?, accountnumber?, status?, effectivedate?, activeonly? }
     */
    getAll: async (): Promise<HouseBankMaster[]> => {
        try {
            const response = await apiClient.post<
                AccountingConfigResponse<HouseBankMaster>
            >(API_ENDPOINTS.ACCOUNTING_CONFIG.HOUSEBANKS.GET_ALL, {})
            return response.data?.data || response.data?.response || []
        } catch (error) {
            if (
                (error as { response?: { status?: number } }).response
                    ?.status === 404
            ) {
                return []
            }
            throw error
        }
    },

    /**
     * Save or update a house bank account
     * Backend expects: [housebank] - flat array with companycode
     */
    save: async (
        housebank: Partial<HouseBankMaster>
    ): Promise<HouseBankMaster[]> => {
        const { companycode } = getSelectedConfig()
        const response = await apiClient.post<
            AccountingConfigResponse<HouseBankMaster>
        >(API_ENDPOINTS.ACCOUNTING_CONFIG.HOUSEBANKS.SAVE, [
            { ...housebank, companycode },
        ])
        return response.data?.response || []
    },

    /**
     * Delete a house bank account by id
     * Backend expects: { ids: [number], companycode }
     */
    delete: async (id: number): Promise<void> => {
        const { companycode } = getSelectedConfig()
        await apiClient.post(
            API_ENDPOINTS.ACCOUNTING_CONFIG.HOUSEBANKS.DELETE,
            { ids: [id], companycode }
        )
    },
}

// ===== Transaction Master Service =====

export const transactionMasterService = {
    /**
     * Get all financial transaction info
     * Filters by FINANCIALTYPE = 'FIN' for accounting-related transactions
     */
    getAll: async (): Promise<TransactionMaster[]> => {
        try {
            const response = await apiClient.post<
                AccountingConfigResponse<TransactionMaster>
            >(API_ENDPOINTS.TRANSACTIONMASTER.GET_ALL, {
                filterparam: {
                    FINANCIALTYPE: 'FIN',
                },
            })
            return response.data?.data || response.data?.response || []
        } catch (error) {
            if (
                (error as { response?: { status?: number } }).response
                    ?.status === 404
            ) {
                return []
            }
            throw error
        }
    },
}

// ===== Ledger Master Service =====

export const ledgerService = {
    /**
     * Get all ledgers
     */
    getAll: async (): Promise<LedgerMaster[]> => {
        try {
            const response = await apiClient.post<
                AccountingConfigResponse<LedgerMaster>
            >(API_ENDPOINTS.ACCOUNTING_CONFIG.LEDGERS.GET_ALL, {})
            return response.data?.data || response.data?.response || []
        } catch (error) {
            // Return empty array for 404 (API not implemented yet) - allows caching
            if (
                (error as { response?: { status?: number } }).response
                    ?.status === 404
            ) {
                return []
            }
            throw error
        }
    },

    /**
     * Save or update a ledger
     * Backend expects: [ledger] - flat array with companycode
     */
    save: async (ledger: Partial<LedgerMaster>): Promise<LedgerMaster[]> => {
        const { companycode } = getSelectedConfig()
        const response = await apiClient.post<
            AccountingConfigResponse<LedgerMaster>
        >(API_ENDPOINTS.ACCOUNTING_CONFIG.LEDGERS.SAVE, [
            { ...ledger, companycode },
        ])
        return response.data?.response || []
    },

    /**
     * Delete a ledger by id
     * Backend expects: { ids: [number], companycode }
     */
    delete: async (id: number): Promise<void> => {
        const { companycode } = getSelectedConfig()
        await apiClient.post(API_ENDPOINTS.ACCOUNTING_CONFIG.LEDGERS.DELETE, {
            ids: [id],
            companycode,
        })
    },
}

// ===== Accounting Group Master Service =====

export const accountingGroupService = {
    /**
     * Get all accounting groups
     */
    getAll: async (): Promise<AccountingGroupMaster[]> => {
        try {
            const response = await apiClient.post<
                AccountingConfigResponse<AccountingGroupMaster>
            >(API_ENDPOINTS.ACCOUNTING_CONFIG.GROUPS.GET_ALL, {})
            return response.data?.data || response.data?.response || []
        } catch (error) {
            if (
                (error as { response?: { status?: number } }).response
                    ?.status === 404
            ) {
                return []
            }
            throw error
        }
    },

    /**
     * Save or update an accounting group
     * Backend expects: [group] - flat array with companycode
     */
    save: async (
        group: Partial<AccountingGroupMaster>
    ): Promise<AccountingGroupMaster[]> => {
        const { companycode } = getSelectedConfig()
        const response = await apiClient.post<
            AccountingConfigResponse<AccountingGroupMaster>
        >(API_ENDPOINTS.ACCOUNTING_CONFIG.GROUPS.SAVE, [
            { ...group, companycode },
        ])
        return response.data?.response || []
    },

    /**
     * Delete an accounting group by id
     * Backend expects: { ids: [number], companycode }
     */
    delete: async (id: number): Promise<void> => {
        const { companycode } = getSelectedConfig()
        await apiClient.post(API_ENDPOINTS.ACCOUNTING_CONFIG.GROUPS.DELETE, {
            ids: [id],
            companycode,
        })
    },
}

// ===== Transaction Mapping Service =====

export const transactionMappingService = {
    /**
     * Get all transaction mappings, optionally filtered by group codes
     * Backend expects: { accountinggroupcodes?: string[], lob?, sublob?, transactioncode? }
     */
    getAll: async (
        accountinggroupcode?: string
    ): Promise<AccountingGroupTransactionMap[]> => {
        try {
            const response = await apiClient.post<
                AccountingConfigResponse<AccountingGroupTransactionMap>
            >(
                API_ENDPOINTS.ACCOUNTING_CONFIG.TRANSACTION_MAP.GET_ALL,
                accountinggroupcode
                    ? { accountinggroupcodes: [accountinggroupcode] }
                    : {}
            )
            return response.data?.data || response.data?.response || []
        } catch (error) {
            if (
                (error as { response?: { status?: number } }).response
                    ?.status === 404
            ) {
                return []
            }
            throw error
        }
    },

    /**
     * Save or update a transaction mapping
     * Backend expects: [mapping] - flat array with companycode
     */
    save: async (
        mapping: Partial<AccountingGroupTransactionMap>
    ): Promise<AccountingGroupTransactionMap[]> => {
        const { companycode } = getSelectedConfig()
        const response = await apiClient.post<
            AccountingConfigResponse<AccountingGroupTransactionMap>
        >(API_ENDPOINTS.ACCOUNTING_CONFIG.TRANSACTION_MAP.SAVE, [
            { ...mapping, companycode },
        ])
        return response.data?.response || []
    },

    /**
     * Delete a transaction mapping by id
     * Backend expects: { ids: [number], companycode }
     */
    delete: async (id: number): Promise<void> => {
        const { companycode } = getSelectedConfig()
        await apiClient.post(
            API_ENDPOINTS.ACCOUNTING_CONFIG.TRANSACTION_MAP.DELETE,
            { ids: [id], companycode }
        )
    },
}

// ===== Rule Master Service =====

export const ruleMasterService = {
    /**
     * Get all rule masters
     * Backend expects: { ids?, accruleids? }
     */
    getAll: async (): Promise<AccountingRuleMaster[]> => {
        try {
            const response = await apiClient.post<
                AccountingConfigResponse<AccountingRuleMaster>
            >(API_ENDPOINTS.ACCOUNTING_CONFIG.RULE_MASTER.GET_ALL, {})
            return response.data?.data || response.data?.response || []
        } catch (error) {
            if (
                (error as { response?: { status?: number } }).response
                    ?.status === 404
            ) {
                return []
            }
            throw error
        }
    },

    /**
     * Save or update a rule master
     * Backend expects: [rule] - flat array with companycode
     */
    save: async (
        rule: Partial<AccountingRuleMaster>
    ): Promise<AccountingRuleMaster[]> => {
        const { companycode } = getSelectedConfig()
        const response = await apiClient.post<
            AccountingConfigResponse<AccountingRuleMaster>
        >(API_ENDPOINTS.ACCOUNTING_CONFIG.RULE_MASTER.SAVE, [
            { ...rule, companycode },
        ])
        return response.data?.response || []
    },

    /**
     * Delete a rule master by id
     * Backend expects: { ids: [number], companycode }
     */
    delete: async (id: number): Promise<void> => {
        const { companycode } = getSelectedConfig()
        await apiClient.post(
            API_ENDPOINTS.ACCOUNTING_CONFIG.RULE_MASTER.DELETE,
            { ids: [id], companycode }
        )
    },
}

// ===== Rule Entry Service (DR/CR Entries) =====

export const ruleEntryService = {
    /**
     * Get all rule entries, optionally filtered by accruleids
     * Backend expects: { ids?, accruleids?, ledgercodes? }
     */
    getAll: async (acccode?: string): Promise<AccountingRule[]> => {
        try {
            const response = await apiClient.post<
                AccountingConfigResponse<AccountingRule>
            >(
                API_ENDPOINTS.ACCOUNTING_CONFIG.RULES.GET_ALL,
                acccode ? { accruleids: [parseInt(acccode)] } : {}
            )
            return response.data?.data || response.data?.response || []
        } catch (error) {
            if (
                (error as { response?: { status?: number } }).response
                    ?.status === 404
            ) {
                return []
            }
            throw error
        }
    },

    /**
     * Get rule entries by accruleid
     */
    getByAccCode: async (
        accruleid: string | number
    ): Promise<AccountingRule[]> => {
        try {
            const ruleId =
                typeof accruleid === 'string' ? parseInt(accruleid) : accruleid
            const response = await apiClient.post<
                AccountingConfigResponse<AccountingRule>
            >(API_ENDPOINTS.ACCOUNTING_CONFIG.RULES.GET_ALL, {
                accruleids: [ruleId],
            })
            return response.data?.data || response.data?.response || []
        } catch (error) {
            if (
                (error as { response?: { status?: number } }).response
                    ?.status === 404
            ) {
                return []
            }
            throw error
        }
    },

    /**
     * Save or update a rule entry
     * Backend expects: [entry] - flat array with companycode
     */
    save: async (entry: Partial<AccountingRule>): Promise<AccountingRule[]> => {
        const { companycode } = getSelectedConfig()
        const response = await apiClient.post<
            AccountingConfigResponse<AccountingRule>
        >(API_ENDPOINTS.ACCOUNTING_CONFIG.RULES.SAVE, [
            { ...entry, companycode },
        ])
        return response.data?.response || []
    },

    /**
     * Delete a rule entry by id
     * Backend expects: { ids: [number], companycode }
     */
    delete: async (id: number): Promise<void> => {
        const { companycode } = getSelectedConfig()
        await apiClient.post(API_ENDPOINTS.ACCOUNTING_CONFIG.RULES.DELETE, {
            ids: [id],
            companycode,
        })
    },
}

// ===== Scenario Dependency Service =====

export const scenarioDependencyService = {
    /**
     * Get all scenario dependencies, optionally filtered by group codes
     * Backend expects: { accountingscenariodependencyuids?, accountinggroupcodes? }
     */
    getAll: async (
        accountinggroupcode?: string
    ): Promise<AccountingScenarioDependency[]> => {
        try {
            const response = await apiClient.post<
                AccountingConfigResponse<AccountingScenarioDependency>
            >(
                API_ENDPOINTS.ACCOUNTING_CONFIG.DEPENDENCY.GET_ALL,
                accountinggroupcode
                    ? { accountinggroupcodes: [accountinggroupcode] }
                    : {}
            )
            return response.data?.data || response.data?.response || []
        } catch (error) {
            if (
                (error as { response?: { status?: number } }).response
                    ?.status === 404
            ) {
                return []
            }
            throw error
        }
    },

    /**
     * Get dependencies by group code
     */
    getByGroup: async (
        accountinggroupcode: string
    ): Promise<AccountingScenarioDependency[]> => {
        try {
            const response = await apiClient.post<
                AccountingConfigResponse<AccountingScenarioDependency>
            >(API_ENDPOINTS.ACCOUNTING_CONFIG.DEPENDENCY.GET_ALL, {
                accountinggroupcodes: [accountinggroupcode],
            })
            return response.data?.data || response.data?.response || []
        } catch (error) {
            if (
                (error as { response?: { status?: number } }).response
                    ?.status === 404
            ) {
                return []
            }
            throw error
        }
    },

    /**
     * Save or update a scenario dependency
     * Backend expects: [dependency] - flat array with companycode
     */
    save: async (
        dependency: Partial<AccountingScenarioDependency>
    ): Promise<AccountingScenarioDependency[]> => {
        const { companycode } = getSelectedConfig()
        const response = await apiClient.post<
            AccountingConfigResponse<AccountingScenarioDependency>
        >(API_ENDPOINTS.ACCOUNTING_CONFIG.DEPENDENCY.SAVE, [
            { ...dependency, companycode },
        ])
        return response.data?.response || []
    },

    /**
     * Delete a scenario dependency by uid
     * Backend expects: { accountingscenariodependencyuids: [guid], companycode }
     */
    delete: async (uid: string): Promise<void> => {
        const { companycode } = getSelectedConfig()
        await apiClient.post(
            API_ENDPOINTS.ACCOUNTING_CONFIG.DEPENDENCY.DELETE,
            { accountingscenariodependencyuids: [uid], companycode }
        )
    },
}

// ===== Scenario Data Service =====

export const scenarioDataService = {
    /**
     * Get all scenario data, optionally filtered by group codes
     * Backend expects: { accountingscenariodatauids?, accountinggroupcodes? }
     */
    getAll: async (
        accountinggroupcode?: string
    ): Promise<AccountingScenarioData[]> => {
        try {
            const response = await apiClient.post<
                AccountingConfigResponse<AccountingScenarioData>
            >(
                API_ENDPOINTS.ACCOUNTING_CONFIG.SCENARIO_DATA.GET_ALL,
                accountinggroupcode
                    ? { accountinggroupcodes: [accountinggroupcode] }
                    : {}
            )
            return response.data?.data || response.data?.response || []
        } catch (error) {
            if (
                (error as { response?: { status?: number } }).response
                    ?.status === 404
            ) {
                return []
            }
            throw error
        }
    },

    /**
     * Get scenario data by group code
     */
    getByGroup: async (
        accountinggroupcode: string
    ): Promise<AccountingScenarioData[]> => {
        try {
            const response = await apiClient.post<
                AccountingConfigResponse<AccountingScenarioData>
            >(API_ENDPOINTS.ACCOUNTING_CONFIG.SCENARIO_DATA.GET_ALL, {
                accountinggroupcodes: [accountinggroupcode],
            })
            return response.data?.data || response.data?.response || []
        } catch (error) {
            if (
                (error as { response?: { status?: number } }).response
                    ?.status === 404
            ) {
                return []
            }
            throw error
        }
    },

    /**
     * Save or update scenario data
     * Backend expects: [scenario] - flat array with companycode
     */
    save: async (
        scenario: Partial<AccountingScenarioData>
    ): Promise<AccountingScenarioData[]> => {
        const { companycode } = getSelectedConfig()
        const response = await apiClient.post<
            AccountingConfigResponse<AccountingScenarioData>
        >(API_ENDPOINTS.ACCOUNTING_CONFIG.SCENARIO_DATA.SAVE, [
            { ...scenario, companycode },
        ])
        return response.data?.response || []
    },

    /**
     * Delete scenario data by uid
     * Backend expects: { accountingscenariodatauids: [Guid], companycode }
     */
    delete: async (uid: string): Promise<void> => {
        const { companycode } = getSelectedConfig()
        await apiClient.post(
            API_ENDPOINTS.ACCOUNTING_CONFIG.SCENARIO_DATA.DELETE,
            { accountingscenariodatauids: [uid], companycode }
        )
    },
}

// ===== Scenario Rule Mapping Service =====

export const scenarioRuleMappingService = {
    /**
     * Get all scenario-rule mappings, optionally filtered
     * Backend expects: { ids?, accruleids?, accountinggroupcodes? }
     */
    getAll: async (filters?: {
        accountinggroupcode?: string
        accountingscenariocode?: string
    }): Promise<AccountingScenarioRuleMap[]> => {
        try {
            const request: Record<string, unknown> = {}
            if (filters?.accountinggroupcode) {
                request.accountinggroupcodes = [filters.accountinggroupcode]
            }
            // Note: backend doesn't filter by scenariocode in GET, we filter client-side
            const response = await apiClient.post<
                AccountingConfigResponse<AccountingScenarioRuleMap>
            >(
                API_ENDPOINTS.ACCOUNTING_CONFIG.SCENARIO_RULE_MAP.GET_ALL,
                request
            )
            return response.data?.data || response.data?.response || []
        } catch (error) {
            if (
                (error as { response?: { status?: number } }).response
                    ?.status === 404
            ) {
                return []
            }
            throw error
        }
    },

    /**
     * Get mappings by scenario code
     */
    getByScenario: async (
        accountinggroupcode: string,
        _accountingscenariocode: string
    ): Promise<AccountingScenarioRuleMap[]> => {
        try {
            const response = await apiClient.post<
                AccountingConfigResponse<AccountingScenarioRuleMap>
            >(API_ENDPOINTS.ACCOUNTING_CONFIG.SCENARIO_RULE_MAP.GET_ALL, {
                accountinggroupcodes: [accountinggroupcode],
            })
            return response.data?.data || response.data?.response || []
        } catch (error) {
            if (
                (error as { response?: { status?: number } }).response
                    ?.status === 404
            ) {
                return []
            }
            throw error
        }
    },

    /**
     * Save or update a scenario-rule mapping
     * Backend expects: [mapping] - flat array with companycode
     */
    save: async (
        mapping: Partial<AccountingScenarioRuleMap>
    ): Promise<AccountingScenarioRuleMap[]> => {
        const { companycode } = getSelectedConfig()
        const response = await apiClient.post<
            AccountingConfigResponse<AccountingScenarioRuleMap>
        >(API_ENDPOINTS.ACCOUNTING_CONFIG.SCENARIO_RULE_MAP.SAVE, [
            { ...mapping, companycode },
        ])
        return response.data?.response || []
    },

    /**
     * Delete a scenario-rule mapping by id
     * Backend expects: { ids: [number], companycode }
     */
    delete: async (id: number): Promise<void> => {
        const { companycode } = getSelectedConfig()
        await apiClient.post(
            API_ENDPOINTS.ACCOUNTING_CONFIG.SCENARIO_RULE_MAP.DELETE,
            { ids: [id], companycode }
        )
    },
}

// ===== Combined Service Export =====

export const accountingConfigService = {
    housebanks: houseBankService,
    transactionMasters: transactionMasterService,
    ledgers: ledgerService,
    groups: accountingGroupService,
    transactionMappings: transactionMappingService,
    ruleMasters: ruleMasterService,
    ruleEntries: ruleEntryService,
    scenarioDependencies: scenarioDependencyService,
    scenarioData: scenarioDataService,
    scenarioRuleMappings: scenarioRuleMappingService,
}

export default accountingConfigService
