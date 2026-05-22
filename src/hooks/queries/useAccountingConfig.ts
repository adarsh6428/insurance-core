/**
 * React Query hooks for Accounting Configuration
 * Provides data fetching, mutations, and cache management for accounting setup
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'

import { queryKeys, CACHE_TIMES } from '@/lib/queryClient'
import type {
    HouseBankMaster,
    LedgerMaster,
    AccountingGroupMaster,
    AccountingGroupTransactionMap,
    AccountingRuleMaster,
    AccountingRule,
    AccountingScenarioDependency,
    AccountingScenarioData,
    AccountingScenarioRuleMap,
} from '@/types/accountingConfig.types'
import {
    houseBankService,
    transactionMasterService,
    ledgerService,
    accountingGroupService,
    transactionMappingService,
    ruleMasterService,
    ruleEntryService,
    scenarioDependencyService,
    scenarioDataService,
    scenarioRuleMappingService,
} from '@modules/banking/services/accountingConfigService'

// Shared query options for accounting config
// retry: false because 404 is handled in service layer (returns [])
const ACCOUNTING_QUERY_OPTIONS = {
    ...CACHE_TIMES.STATIC,
    retry: false,
} as const

// ===== House Bank Hooks =====

/**
 * Hook to fetch all house bank accounts
 */
export function useHouseBanks() {
    const queryClient = useQueryClient()
    const query = useQuery({
        queryKey: queryKeys.accountingConfig.housebanks(),
        queryFn: houseBankService.getAll,
        ...ACCOUNTING_QUERY_OPTIONS,
    })

    const invalidate = async () => {
        await queryClient.invalidateQueries({
            queryKey: queryKeys.accountingConfig.housebanks(),
        })
    }

    return {
        ...query,
        invalidate,
    }
}

/**
 * Hook to save/update a house bank account
 */
export function useSaveHouseBank() {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: (housebank: Partial<HouseBankMaster>) =>
            houseBankService.save(housebank),
        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: queryKeys.accountingConfig.housebanks(),
            })
        },
    })
}

/**
 * Hook to delete a house bank account by id
 */
export function useDeleteHouseBank() {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: (id: number) => houseBankService.delete(id),
        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: queryKeys.accountingConfig.housebanks(),
            })
        },
    })
}

// ===== Transaction Master Hooks =====

/**
 * Hook to fetch all transaction masters
 */
export function useTransactionMasters() {
    return useQuery({
        queryKey: queryKeys.accountingConfig.transactionMasters(),
        queryFn: transactionMasterService.getAll,
        ...ACCOUNTING_QUERY_OPTIONS,
    })
}

// ===== Ledger Hooks =====

/**
 * Hook to fetch all ledgers with cache invalidation
 */
export function useLedgers() {
    const queryClient = useQueryClient()
    const query = useQuery({
        queryKey: queryKeys.accountingConfig.ledgers(),
        queryFn: ledgerService.getAll,
        ...ACCOUNTING_QUERY_OPTIONS,
    })

    const invalidate = async () => {
        await queryClient.invalidateQueries({
            queryKey: queryKeys.accountingConfig.ledgers(),
        })
    }

    return {
        ...query,
        invalidate,
    }
}

/**
 * Hook to save/update a ledger
 */
export function useSaveLedger() {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: (ledger: Partial<LedgerMaster>) =>
            ledgerService.save(ledger),
        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: queryKeys.accountingConfig.ledgers(),
            })
        },
    })
}

/**
 * Hook to delete a ledger by id
 */
export function useDeleteLedger() {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: (id: number) => ledgerService.delete(id),
        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: queryKeys.accountingConfig.ledgers(),
            })
        },
    })
}

// ===== Accounting Group Hooks =====

/**
 * Hook to fetch all accounting groups
 */
export function useAccountingGroups() {
    return useQuery({
        queryKey: queryKeys.accountingConfig.groups(),
        queryFn: accountingGroupService.getAll,
        ...ACCOUNTING_QUERY_OPTIONS,
    })
}

/**
 * Hook to save/update an accounting group
 */
export function useSaveAccountingGroup() {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: (group: Partial<AccountingGroupMaster>) =>
            accountingGroupService.save(group),
        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: queryKeys.accountingConfig.groups(),
            })
        },
    })
}

/**
 * Hook to delete an accounting group by id
 */
export function useDeleteAccountingGroup() {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: (id: number) => accountingGroupService.delete(id),
        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: queryKeys.accountingConfig.groups(),
            })
        },
    })
}

// ===== Transaction Mapping Hooks =====

/**
 * Hook to fetch transaction mappings, optionally filtered by group code
 */
export function useTransactionMappings(accountinggroupcode?: string) {
    const queryClient = useQueryClient()
    const query = useQuery({
        queryKey:
            queryKeys.accountingConfig.transactionMappings(accountinggroupcode),
        queryFn: () => transactionMappingService.getAll(accountinggroupcode),
        ...ACCOUNTING_QUERY_OPTIONS,
    })

    const invalidate = async () => {
        await queryClient.invalidateQueries({
            queryKey:
                queryKeys.accountingConfig.transactionMappings(
                    accountinggroupcode
                ),
        })
    }

    return { ...query, invalidate }
}

/**
 * Hook to save/update a transaction mapping
 */
export function useSaveTransactionMapping() {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: (mapping: Partial<AccountingGroupTransactionMap>) =>
            transactionMappingService.save(mapping),
        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: queryKeys.accountingConfig.transactionMappings(),
            })
        },
    })
}

/**
 * Hook to delete a transaction mapping by id
 */
export function useDeleteTransactionMapping() {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: (id: number) => transactionMappingService.delete(id),
        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: queryKeys.accountingConfig.transactionMappings(),
            })
        },
    })
}

// ===== Rule Master Hooks =====

/**
 * Hook to fetch all rule masters
 */
export function useRuleMasters() {
    const queryClient = useQueryClient()
    const query = useQuery({
        queryKey: queryKeys.accountingConfig.ruleMasters(),
        queryFn: ruleMasterService.getAll,
        ...ACCOUNTING_QUERY_OPTIONS,
    })

    const invalidate = async () => {
        await queryClient.invalidateQueries({
            queryKey: queryKeys.accountingConfig.ruleMasters(),
        })
    }

    return {
        ...query,
        invalidate,
    }
}

/**
 * Hook to save/update a rule master
 */
export function useSaveRuleMaster() {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: (rule: Partial<AccountingRuleMaster>) =>
            ruleMasterService.save(rule),
        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: queryKeys.accountingConfig.ruleMasters(),
            })
        },
    })
}

/**
 * Hook to delete a rule master by id
 */
export function useDeleteRuleMaster() {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: (id: number) => ruleMasterService.delete(id),
        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: queryKeys.accountingConfig.ruleMasters(),
            })
        },
    })
}

// ===== Rule Entry Hooks =====

/**
 * Hook to fetch rule entries, optionally filtered by acccode
 */
export function useRuleEntries(acccode?: string) {
    return useQuery({
        queryKey: queryKeys.accountingConfig.ruleEntries(acccode),
        queryFn: () =>
            acccode
                ? ruleEntryService.getByAccCode(acccode)
                : ruleEntryService.getAll(),
        ...ACCOUNTING_QUERY_OPTIONS,
        enabled: acccode !== undefined,
    })
}

/**
 * Hook to fetch all rule entries
 */
export function useAllRuleEntries() {
    return useQuery({
        queryKey: queryKeys.accountingConfig.ruleEntries(),
        queryFn: () => ruleEntryService.getAll(),
        ...ACCOUNTING_QUERY_OPTIONS,
    })
}

/**
 * Hook to save/update a rule entry
 */
export function useSaveRuleEntry() {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: (entry: Partial<AccountingRule>) =>
            ruleEntryService.save(entry),
        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: queryKeys.accountingConfig.ruleEntries(),
            })
        },
    })
}

/**
 * Hook to delete a rule entry by id
 */
export function useDeleteRuleEntry() {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: (id: number) => ruleEntryService.delete(id),
        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: queryKeys.accountingConfig.ruleEntries(),
            })
        },
    })
}

// ===== Scenario Dependency Hooks =====

/**
 * Hook to fetch scenario dependencies, optionally filtered by group code
 */
export function useScenarioDependencies(accountinggroupcode?: string) {
    const queryClient = useQueryClient()
    const query = useQuery({
        queryKey:
            queryKeys.accountingConfig.scenarioDependencies(
                accountinggroupcode
            ),
        queryFn: () =>
            accountinggroupcode
                ? scenarioDependencyService.getByGroup(accountinggroupcode)
                : scenarioDependencyService.getAll(),
        ...ACCOUNTING_QUERY_OPTIONS,
    })

    const invalidate = async () => {
        await queryClient.invalidateQueries({
            queryKey:
                queryKeys.accountingConfig.scenarioDependencies(
                    accountinggroupcode
                ),
        })
    }

    return { ...query, invalidate }
}

/**
 * Hook to save/update a scenario dependency
 */
export function useSaveScenarioDependency() {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: (dependency: Partial<AccountingScenarioDependency>) =>
            scenarioDependencyService.save(dependency),
        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: queryKeys.accountingConfig.scenarioDependencies(),
            })
        },
    })
}

/**
 * Hook to delete a scenario dependency by uid
 */
export function useDeleteScenarioDependency() {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: (uid: string) => scenarioDependencyService.delete(uid),
        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: queryKeys.accountingConfig.scenarioDependencies(),
            })
        },
    })
}

// ===== Scenario Data Hooks =====

/**
 * Hook to fetch scenario data, optionally filtered by group code
 */
export function useScenarioData(accountinggroupcode?: string) {
    const queryClient = useQueryClient()
    const query = useQuery({
        queryKey: queryKeys.accountingConfig.scenarioData(accountinggroupcode),
        queryFn: () =>
            accountinggroupcode
                ? scenarioDataService.getByGroup(accountinggroupcode)
                : scenarioDataService.getAll(),
        ...ACCOUNTING_QUERY_OPTIONS,
    })

    const invalidate = async () => {
        await queryClient.invalidateQueries({
            queryKey:
                queryKeys.accountingConfig.scenarioData(accountinggroupcode),
        })
    }

    return { ...query, invalidate }
}

/**
 * Hook to save/update scenario data
 */
export function useSaveScenarioData() {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: (scenario: Partial<AccountingScenarioData>) =>
            scenarioDataService.save(scenario),
        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: queryKeys.accountingConfig.scenarioData(),
            })
        },
    })
}

/**
 * Hook to delete scenario data by uid
 */
export function useDeleteScenarioData() {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: (uid: string) => scenarioDataService.delete(uid),
        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: queryKeys.accountingConfig.scenarioData(),
            })
        },
    })
}

// ===== Scenario Rule Mapping Hooks =====

/**
 * Hook to fetch scenario-rule mappings, optionally filtered
 */
export function useScenarioRuleMappings(
    accountinggroupcode?: string,
    accountingscenariocode?: string
) {
    const queryClient = useQueryClient()
    const query = useQuery({
        queryKey: queryKeys.accountingConfig.scenarioRuleMappings(
            accountinggroupcode,
            accountingscenariocode
        ),
        queryFn: () =>
            scenarioRuleMappingService.getAll(
                accountinggroupcode || accountingscenariocode
                    ? { accountinggroupcode, accountingscenariocode }
                    : undefined
            ),
        ...ACCOUNTING_QUERY_OPTIONS,
    })

    const invalidate = async () => {
        await queryClient.invalidateQueries({
            queryKey: queryKeys.accountingConfig.scenarioRuleMappings(
                accountinggroupcode,
                accountingscenariocode
            ),
        })
    }

    return { ...query, invalidate }
}

/**
 * Hook to save/update a scenario-rule mapping
 */
export function useSaveScenarioRuleMapping() {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: (mapping: Partial<AccountingScenarioRuleMap>) =>
            scenarioRuleMappingService.save(mapping),
        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: queryKeys.accountingConfig.scenarioRuleMappings(),
            })
        },
    })
}

/**
 * Hook to delete a scenario-rule mapping by id
 */
export function useDeleteScenarioRuleMapping() {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: (id: number) => scenarioRuleMappingService.delete(id),
        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: queryKeys.accountingConfig.scenarioRuleMappings(),
            })
        },
    })
}

// ===== Invalidation Helpers =====

/**
 * Hook to get invalidation functions for all accounting config queries
 */
export function useAccountingConfigInvalidation() {
    const queryClient = useQueryClient()

    return {
        invalidateAll: () =>
            queryClient.invalidateQueries({
                queryKey: queryKeys.accountingConfig.all,
            }),
        invalidateHouseBanks: () =>
            queryClient.invalidateQueries({
                queryKey: queryKeys.accountingConfig.housebanks(),
            }),
        invalidateLedgers: () =>
            queryClient.invalidateQueries({
                queryKey: queryKeys.accountingConfig.ledgers(),
            }),
        invalidateGroups: () =>
            queryClient.invalidateQueries({
                queryKey: queryKeys.accountingConfig.groups(),
            }),
        invalidateTransactionMappings: () =>
            queryClient.invalidateQueries({
                queryKey: queryKeys.accountingConfig.transactionMappings(),
            }),
        invalidateRuleMasters: () =>
            queryClient.invalidateQueries({
                queryKey: queryKeys.accountingConfig.ruleMasters(),
            }),
        invalidateRuleEntries: () =>
            queryClient.invalidateQueries({
                queryKey: queryKeys.accountingConfig.ruleEntries(),
            }),
        invalidateScenarioDependencies: () =>
            queryClient.invalidateQueries({
                queryKey: queryKeys.accountingConfig.scenarioDependencies(),
            }),
        invalidateScenarioData: () =>
            queryClient.invalidateQueries({
                queryKey: queryKeys.accountingConfig.scenarioData(),
            }),
        invalidateScenarioRuleMappings: () =>
            queryClient.invalidateQueries({
                queryKey: queryKeys.accountingConfig.scenarioRuleMappings(),
            }),
    }
}
