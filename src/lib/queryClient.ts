import { QueryClient } from '@tanstack/react-query'
import { toast } from '@/utils/toast'
import type { ApiError } from '@/types'

/**
 * Check if an error is retryable (network error or 5xx server error)
 * Don't retry 4xx client errors as they indicate invalid requests
 */
function shouldRetry(failureCount: number, error: Error): boolean {
    const maxRetries = 2 // Industry standard: 1-2 retries for quick failure feedback
    if (failureCount >= maxRetries) return false

    const apiError = error as ApiError
    const status = apiError.response?.status

    // Don't retry if we have a status code, except for transient gateway errors
    if (status) {
        // Only retry transient gateway/infrastructure errors
        const retryableStatuses = [502, 503, 504] // Bad Gateway, Service Unavailable, Gateway Timeout
        return retryableStatuses.includes(status)
    }

    // Retry network errors (no response/status)
    return true
}

// Create a client with optimized defaults
export const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            // Data is considered fresh for 5 minutes
            staleTime: 5 * 60 * 1000,

            // Cache data for 10 minutes
            gcTime: 10 * 60 * 1000,

            // Retry failed requests (only network/server errors, not 4xx)
            retry: shouldRetry,
            retryDelay: (attemptIndex) =>
                Math.min(1000 * 2 ** attemptIndex, 10000), // max 10s

            // Don't refetch on window focus globally - enable per-query where needed
            refetchOnWindowFocus: false,

            // Refetch on reconnect
            refetchOnReconnect: true,

            // Don't refetch on mount if data is fresh - preserves caching
            // Use resetQueries after mutations to force fresh fetch
            refetchOnMount: false,
        },
        mutations: {
            // Retry mutations only on network/server errors
            retry: (failureCount, error) =>
                shouldRetry(failureCount, error as Error),

            // Global error handler for mutations
            // Note: Most API errors are already handled by validateAPIResponse which shows toasts
            // This handler catches errors from axios interceptor (network errors, 4xx/5xx responses)
            onError: (error: Error) => {
                const apiError = error as ApiError
                const data = apiError.response?.data

                // Skip if no response data - toast was likely already shown by validateAPIResponse
                if (!data) {
                    // Only show generic message if error doesn't already contain useful info
                    if (
                        apiError.message &&
                        !apiError.message.includes('API returned')
                    ) {
                        toast.error(apiError.message)
                    }
                    return
                }

                // Handle wrapped response: {statusCode, statusMsg, message: [{key, value, type}]}
                if (
                    typeof data === 'object' &&
                    Array.isArray(data.message) &&
                    data.message.length > 0
                ) {
                    toast.fromApiResponses(
                        data.message as Array<{
                            key?: string
                            value?: string
                            type?: string | null
                        }>
                    )
                }
                // Handle array of API response messages: [{key, value, type}]
                else if (Array.isArray(data) && data.length > 0) {
                    toast.fromApiResponses(
                        data as Array<{
                            key?: string
                            value?: string
                            type?: string | null
                        }>
                    )
                }
                // Handle single API response message: {key, value, type}
                else if (typeof data === 'object' && 'value' in data) {
                    toast.fromApiResponse(
                        data as {
                            key?: string
                            value?: string
                            type?: string | null
                        }
                    )
                }
                // Handle standard error format
                else {
                    const errorMessage =
                        data?.statusMsg ||
                        (typeof data?.message === 'string'
                            ? data.message
                            : null) ||
                        apiError.message ||
                        'An error occurred'
                    toast.error(errorMessage)
                }
            },
        },
    },
})

// Query keys factory for type-safe and organized query keys
export const queryKeys = {
    // Auth
    auth: {
        all: ['auth'] as const,
        user: () => [...queryKeys.auth.all, 'user'] as const,
    },

    // Master Keywords (dropdown values like PAYMENTMETHOD, BANKNAME, etc.)
    masterKeywords: (keywords: string[]) =>
        ['masterKeywords', ...keywords.sort()] as const,

    // Configuration Settings by category
    configSettings: (keycategory: string, companycode?: string) =>
        ['configSettings', keycategory, companycode] as const,

    // Terms & Conditions
    termsAndConditions: {
        all: ['termsAndConditions'] as const,
        list: (params: {
            companycode: string
            rolecode: string
            lob?: string
            sublob?: string
            productid?: number
        }) => [...queryKeys.termsAndConditions.all, 'list', params] as const,
        additional: (params: {
            companycode: string
            quotationid: string
            filterparam: { rolecode: string }
            userid: string
        }) =>
            [
                ...queryKeys.termsAndConditions.all,
                'additional',
                params,
            ] as const,
    },

    // Product Config
    productConfig: {
        all: ['productConfig'] as const,
        detail: (productId: number, lob: string, sublob: string) =>
            [
                ...queryKeys.productConfig.all,
                'detail',
                productId,
                lob,
                sublob,
            ] as const,
        formulas: (productId: number, lob: string, sublob: string) =>
            [
                ...queryKeys.productConfig.all,
                'formulas',
                productId,
                lob,
                sublob,
            ] as const,
    },

    // Applications
    applications: {
        all: ['applications'] as const,
        lists: () => [...queryKeys.applications.all, 'list'] as const,
        list: (filters: Record<string, unknown>) =>
            [...queryKeys.applications.all, 'list', filters] as const,
        details: () => [...queryKeys.applications.all, 'detail'] as const,
        detail: (id: string) =>
            [...queryKeys.applications.all, 'detail', id] as const,
    },

    // LOB/SubLOB Master
    lobSubLobMaster: {
        all: ['lobSubLobMaster'] as const,
        list: (filter?: Record<string, unknown>) =>
            [...queryKeys.lobSubLobMaster.all, 'list', filter] as const,
    },

    // Products
    products: {
        all: ['products'] as const,
        list: (lobCode?: string, prodtype?: string) =>
            [...queryKeys.products.all, 'list', lobCode, prodtype] as const,
    },

    // STP Rules
    stpRules: {
        all: ['stpRules'] as const,
        list: (params: { quotationid: string }) =>
            [...queryKeys.stpRules.all, 'list', params] as const,
    },

    // Config STP Rules/Groups/Sets
    configStpRules: {
        all: ['configStpRules'] as const,
        rulesGroupsSets: () =>
            [...queryKeys.configStpRules.all, 'rulesGroupsSets'] as const,
        mappingDetail: (lob: string) =>
            [...queryKeys.configStpRules.all, 'mappingDetail', lob] as const,
    },

    // Comments
    comments: {
        all: ['comments'] as const,
        byReference: (referenceId: string) =>
            [...queryKeys.comments.all, referenceId] as const,
    },

    // Documents
    documents: {
        all: ['documents'] as const,
        byReference: (referenceId: string) =>
            [...queryKeys.documents.all, referenceId] as const,
    },

    // Document Master (document configuration from API)
    docMaster: {
        all: ['docMaster'] as const,
        config: (params: {
            productid: string
            lob: string
            sublob: string
            journeyapplicable?: string[]
        }) => [...queryKeys.docMaster.all, 'config', params] as const,
    },
    // Quotations
    quotations: {
        all: ['quotations'] as const,
        list: () => [...queryKeys.quotations.all, 'list'] as const,
        detail: (quotationId: string) =>
            [...queryKeys.quotations.all, 'detail', quotationId] as const,
    },

    // Proposals (proposal-level detail — e.g. MOTO)
    proposals: {
        all: ['proposals'] as const,
        detail: (proposalId: string) =>
            [...queryKeys.proposals.all, 'detail', proposalId] as const,
    },

    // ===== Financial Instruments =====

    // Receipts
    receipts: {
        all: ['receipts'] as const,
        lists: () => [...queryKeys.receipts.all, 'list'] as const,
        list: (filters: Record<string, unknown>) =>
            [...queryKeys.receipts.all, 'list', filters] as const,
        details: () => [...queryKeys.receipts.all, 'detail'] as const,
        detail: (id: string) =>
            [...queryKeys.receipts.all, 'detail', id] as const,
    },

    // Cash Deposits
    cashDeposits: {
        all: ['cashDeposits'] as const,
        lists: () => [...queryKeys.cashDeposits.all, 'list'] as const,
        list: (filters: Record<string, unknown>) =>
            [...queryKeys.cashDeposits.all, 'list', filters] as const,
        details: () => [...queryKeys.cashDeposits.all, 'detail'] as const,
        detail: (id: string) =>
            [...queryKeys.cashDeposits.all, 'detail', id] as const,
    },

    // Bank Guarantees
    bankGuarantees: {
        all: ['bankGuarantees'] as const,
        lists: () => [...queryKeys.bankGuarantees.all, 'list'] as const,
        list: (filters: Record<string, unknown>) =>
            [...queryKeys.bankGuarantees.all, 'list', filters] as const,
        details: () => [...queryKeys.bankGuarantees.all, 'detail'] as const,
        detail: (id: string) =>
            [...queryKeys.bankGuarantees.all, 'detail', id] as const,
    },

    // Credit Lines
    creditLines: {
        all: ['creditLines'] as const,
        lists: () => [...queryKeys.creditLines.all, 'list'] as const,
        list: (filters: Record<string, unknown>) =>
            [...queryKeys.creditLines.all, 'list', filters] as const,
        details: () => [...queryKeys.creditLines.all, 'detail'] as const,
        detail: (id: string) =>
            [...queryKeys.creditLines.all, 'detail', id] as const,
    },

    // Payment Batches
    paymentBatches: {
        all: ['paymentBatches'] as const,
        lists: () => [...queryKeys.paymentBatches.all, 'list'] as const,
        list: (filters: Record<string, unknown>) =>
            [...queryKeys.paymentBatches.all, 'list', filters] as const,
        details: () => [...queryKeys.paymentBatches.all, 'detail'] as const,
        detail: (id: string) =>
            [...queryKeys.paymentBatches.all, 'detail', id] as const,
    },

    // Customers
    customers: {
        all: ['customers'] as const,
        lists: () => [...queryKeys.customers.all, 'list'] as const,
        list: (filters: Record<string, unknown>) =>
            [...queryKeys.customers.all, 'list', filters] as const,
        details: () => [...queryKeys.customers.all, 'detail'] as const,
        detail: (id: string) =>
            [...queryKeys.customers.all, 'detail', id] as const,
        search: (query: string) =>
            [...queryKeys.customers.all, 'search', query] as const,
    },

    // Workspace (UW, Ops, etc.)
    workspace: {
        all: ['workspace'] as const,
        list: (tab: string, filters: Record<string, unknown>) =>
            [...queryKeys.workspace.all, 'list', tab, filters] as const,
    },

    // Service Requests
    serviceRequests: {
        all: ['serviceRequests'] as const,
        pool: (filters: Record<string, unknown>) =>
            [...queryKeys.serviceRequests.all, 'pool', filters] as const,
        myQueue: (userId: string, filters: Record<string, unknown>) =>
            [
                ...queryKeys.serviceRequests.all,
                'myQueue',
                userId,
                filters,
            ] as const,
        lists: () => [...queryKeys.serviceRequests.all, 'list'] as const,
        list: (filters: Record<string, unknown>) =>
            [...queryKeys.serviceRequests.all, 'list', filters] as const,
        details: () => [...queryKeys.serviceRequests.all, 'detail'] as const,
        detail: (id: string) =>
            [...queryKeys.serviceRequests.all, 'detail', id] as const,
    },

    // Payouts
    payouts: {
        all: ['payouts'] as const,
        pool: (filters: Record<string, unknown>) =>
            [...queryKeys.payouts.all, 'pool', filters] as const,
        myQueue: (userId: string, filters: Record<string, unknown>) =>
            [...queryKeys.payouts.all, 'myQueue', userId, filters] as const,
        lists: () => [...queryKeys.payouts.all, 'list'] as const,
        list: (filters: Record<string, unknown>) =>
            [...queryKeys.payouts.all, 'list', filters] as const,
        details: () => [...queryKeys.payouts.all, 'detail'] as const,
        detail: (id: string) =>
            [...queryKeys.payouts.all, 'detail', id] as const,
    },

    // Stamp Duty
    stampDuty: {
        all: ['stampDuty'] as const,
        lists: () => [...queryKeys.stampDuty.all, 'list'] as const,
        list: (filters: Record<string, unknown>) =>
            [...queryKeys.stampDuty.all, 'list', filters] as const,
        details: () => [...queryKeys.stampDuty.all, 'detail'] as const,
        detail: (id: string) =>
            [...queryKeys.stampDuty.all, 'detail', id] as const,
    },

    // Bank Master (IFSC Master)
    bankMaster: {
        all: ['bankMaster'] as const,
        lists: () => [...queryKeys.bankMaster.all, 'list'] as const,
        list: (filters: Record<string, unknown>) =>
            [...queryKeys.bankMaster.all, 'list', filters] as const,
    },

    // Endorsements
    endorsements: {
        all: ['endorsements'] as const,
        pool: (filters: Record<string, unknown>) =>
            [...queryKeys.endorsements.all, 'pool', filters] as const,
        myQueue: (userId: string, filters: Record<string, unknown>) =>
            [
                ...queryKeys.endorsements.all,
                'myQueue',
                userId,
                filters,
            ] as const,
        lists: () => [...queryKeys.endorsements.all, 'list'] as const,
        list: (filters: Record<string, unknown>) =>
            [...queryKeys.endorsements.all, 'list', filters] as const,
        details: () => [...queryKeys.endorsements.all, 'detail'] as const,
        detail: (id: string) =>
            [...queryKeys.endorsements.all, 'detail', id] as const,
    },

    // Claims
    claims: {
        all: ['claims'] as const,
        pool: (filters: Record<string, unknown>) =>
            [...queryKeys.claims.all, 'pool', filters] as const,
        myQueue: (userId: string, filters: Record<string, unknown>) =>
            [...queryKeys.claims.all, 'myQueue', userId, filters] as const,
        lists: () => [...queryKeys.claims.all, 'list'] as const,
        list: (filters: Record<string, unknown>) =>
            [...queryKeys.claims.all, 'list', filters] as const,
        details: () => [...queryKeys.claims.all, 'detail'] as const,
        detail: (id: string) =>
            [...queryKeys.claims.all, 'detail', id] as const,
        surveys: (claimId: string) =>
            [...queryKeys.claims.all, 'surveys', claimId] as const,
        reserves: (claimId: string) =>
            [...queryKeys.claims.all, 'reserves', claimId] as const,
        settlements: (claimId: string) =>
            [...queryKeys.claims.all, 'settlements', claimId] as const,
        notes: (claimId: string) =>
            [...queryKeys.claims.all, 'notes', claimId] as const,
        approvals: (claimId: string) =>
            [...queryKeys.claims.all, 'approvals', claimId] as const,
    },

    // Policies
    policies: {
        all: ['policies'] as const,
        lists: () => [...queryKeys.policies.all, 'list'] as const,
        list: (filters: Record<string, unknown>) =>
            [...queryKeys.policies.all, 'list', filters] as const,
        details: () => [...queryKeys.policies.all, 'detail'] as const,
        detail: (id: string) =>
            [...queryKeys.policies.all, 'detail', id] as const,
        documents: (policyId: string) =>
            [...queryKeys.policies.all, 'documents', policyId] as const,
        endorsements: (policyId: string) =>
            [...queryKeys.policies.all, 'endorsements', policyId] as const,
        claims: (policyId: string) =>
            [...queryKeys.policies.all, 'claims', policyId] as const,
        premiumSchedule: (policyId: string) =>
            [...queryKeys.policies.all, 'premiumSchedule', policyId] as const,
    },

    // Accounting Config
    accountingConfig: {
        all: ['accountingConfig'] as const,
        housebanks: () =>
            [...queryKeys.accountingConfig.all, 'housebanks'] as const,
        transactionMasters: () =>
            [...queryKeys.accountingConfig.all, 'transactionMasters'] as const,
        ledgers: () => [...queryKeys.accountingConfig.all, 'ledgers'] as const,
        groups: () => [...queryKeys.accountingConfig.all, 'groups'] as const,
        transactionMappings: (groupCode?: string) =>
            [
                ...queryKeys.accountingConfig.all,
                'transactionMappings',
                ...(groupCode ? [groupCode] : []),
            ] as const,
        ruleMasters: () =>
            [...queryKeys.accountingConfig.all, 'ruleMasters'] as const,
        ruleEntries: (acccode?: string) =>
            [
                ...queryKeys.accountingConfig.all,
                'ruleEntries',
                ...(acccode ? [acccode] : []),
            ] as const,
        scenarioDependencies: (groupCode?: string) =>
            [
                ...queryKeys.accountingConfig.all,
                'scenarioDependencies',
                ...(groupCode ? [groupCode] : []),
            ] as const,
        scenarioData: (groupCode?: string) =>
            [
                ...queryKeys.accountingConfig.all,
                'scenarioData',
                ...(groupCode ? [groupCode] : []),
            ] as const,
        scenarioRuleMappings: (groupCode?: string, scenarioCode?: string) =>
            [
                ...queryKeys.accountingConfig.all,
                'scenarioRuleMappings',
                ...(groupCode ? [groupCode] : []),
                ...(scenarioCode ? [scenarioCode] : []),
            ] as const,
    },

    // Master Data (GetMasterKeywordValues)
    masterData: {
        all: ['masterData'] as const,
        finance: [...['masterData'], 'finance'] as const,
    },

    // ===== Reinsurance Module =====

    reinsurance: {
        currencies: {
            all: ['reinsurance', 'currencies'] as const,
            list: (params: Record<string, unknown>) =>
                [
                    ...queryKeys.reinsurance.currencies.all,
                    'list',
                    params,
                ] as const,
        },
        ratingAgencies: {
            all: ['reinsurance', 'ratingAgencies'] as const,
            list: (params: Record<string, unknown>) =>
                [
                    ...queryKeys.reinsurance.ratingAgencies.all,
                    'list',
                    params,
                ] as const,
        },
        riCoverageGroups: {
            all: ['reinsurance', 'riCoverageGroups'] as const,
            list: (params: Record<string, unknown>) =>
                [
                    ...queryKeys.reinsurance.riCoverageGroups.all,
                    'list',
                    params,
                ] as const,
        },
        reinsurerRatings: {
            all: ['reinsurance', 'reinsurerRatings'] as const,
            list: (params: Record<string, unknown>) =>
                [
                    ...queryKeys.reinsurance.reinsurerRatings.all,
                    'list',
                    params,
                ] as const,
        },
        gradings: {
            all: ['reinsurance', 'gradings'] as const,
            list: (params: Record<string, unknown>) =>
                [
                    ...queryKeys.reinsurance.gradings.all,
                    'list',
                    params,
                ] as const,
        },
        riGroups: {
            all: ['reinsurance', 'riGroups'] as const,
            list: (params: Record<string, unknown>) =>
                [
                    ...queryKeys.reinsurance.riGroups.all,
                    'list',
                    params,
                ] as const,
        },
        countries: {
            all: ['reinsurance', 'countries'] as const,
            list: (params: Record<string, unknown>) =>
                [
                    ...queryKeys.reinsurance.countries.all,
                    'list',
                    params,
                ] as const,
        },
        riProducts: {
            all: ['reinsurance', 'riProducts'] as const,
            list: (params: Record<string, unknown>) =>
                [
                    ...queryKeys.reinsurance.riProducts.all,
                    'list',
                    params,
                ] as const,
        },
        pmlConfig: {
            all: ['reinsurance', 'pmlConfig'] as const,
            list: (params: Record<string, unknown>) =>
                [
                    ...queryKeys.reinsurance.pmlConfig.all,
                    'list',
                    params,
                ] as const,
        },
        piGnpi: {
            all: ['reinsurance', 'piGnpi'] as const,
            list: (params: Record<string, unknown>) =>
                [...queryKeys.reinsurance.piGnpi.all, 'list', params] as const,
        },
        riCessionGroups: {
            all: ['reinsurance', 'riCessionGroups'] as const,
            list: (params: Record<string, unknown>) =>
                [
                    ...queryKeys.reinsurance.riCessionGroups.all,
                    'list',
                    params,
                ] as const,
        },
        riCessionGroupAttrMap: {
            all: ['reinsurance', 'riCessionGroupAttrMap'] as const,
            list: (params: Record<string, unknown>) =>
                [
                    ...queryKeys.reinsurance.riCessionGroupAttrMap.all,
                    'list',
                    params,
                ] as const,
        },
        // Arrangements
        treaties: {
            all: ['reinsurance', 'treaties'] as const,
            list: (params: Record<string, unknown>) =>
                [
                    ...queryKeys.reinsurance.treaties.all,
                    'list',
                    params,
                ] as const,
            detail: (id: string) =>
                [...queryKeys.reinsurance.treaties.all, 'detail', id] as const,
            forProgram: () =>
                [...queryKeys.reinsurance.treaties.all, 'forProgram'] as const,
        },
        treatyTypeMasters: {
            all: ['reinsurance', 'treatyTypeMasters'] as const,
        },
        programs: {
            all: ['reinsurance', 'programs'] as const,
            list: (params: Record<string, unknown>) =>
                [
                    ...queryKeys.reinsurance.programs.all,
                    'list',
                    params,
                ] as const,
        },
        facultative: {
            all: ['reinsurance', 'facultative'] as const,
            list: (params: Record<string, unknown>) =>
                [
                    ...queryKeys.reinsurance.facultative.all,
                    'list',
                    params,
                ] as const,
            detail: (id: string) =>
                [
                    ...queryKeys.reinsurance.facultative.all,
                    'detail',
                    id,
                ] as const,
        },
        retrocessions: {
            all: ['reinsurance', 'retrocessions'] as const,
            list: (params: Record<string, unknown>) =>
                [
                    ...queryKeys.reinsurance.retrocessions.all,
                    'list',
                    params,
                ] as const,
        },
        treatyOpeningBalances: {
            all: ['reinsurance', 'treatyOpeningBalances'] as const,
            list: (params: Record<string, unknown>) =>
                [
                    ...queryKeys.reinsurance.treatyOpeningBalances.all,
                    'list',
                    params,
                ] as const,
        },
        // Claims
        cla: {
            all: ['reinsurance', 'cla'] as const,
            list: (params: Record<string, unknown>) =>
                [...queryKeys.reinsurance.cla.all, 'list', params] as const,
        },
        pla: {
            all: ['reinsurance', 'pla'] as const,
            list: (params: Record<string, unknown>) =>
                [...queryKeys.reinsurance.pla.all, 'list', params] as const,
        },
        riClaims: {
            all: ['reinsurance', 'riClaims'] as const,
            list: (params: Record<string, unknown>) =>
                [
                    ...queryKeys.reinsurance.riClaims.all,
                    'list',
                    params,
                ] as const,
        },
        catastrophicEvents: {
            all: ['reinsurance', 'catastrophicEvents'] as const,
            list: (params: Record<string, unknown>) =>
                [
                    ...queryKeys.reinsurance.catastrophicEvents.all,
                    'list',
                    params,
                ] as const,
        },
        stopLossXl: {
            all: ['reinsurance', 'stopLossXl'] as const,
            list: (params: Record<string, unknown>) =>
                [
                    ...queryKeys.reinsurance.stopLossXl.all,
                    'list',
                    params,
                ] as const,
        },
        riskXlRecovery: {
            all: ['reinsurance', 'riskXlRecovery'] as const,
            list: (params: Record<string, unknown>) =>
                [
                    ...queryKeys.reinsurance.riskXlRecovery.all,
                    'list',
                    params,
                ] as const,
        },
        // Accounting
        proportionalAccounting: {
            all: ['reinsurance', 'proportionalAccounting'] as const,
            list: (params: Record<string, unknown>) =>
                [
                    ...queryKeys.reinsurance.proportionalAccounting.all,
                    'list',
                    params,
                ] as const,
        },
        statementsOfAccount: {
            all: ['reinsurance', 'statementsOfAccount'] as const,
            list: (params: Record<string, unknown>) =>
                [
                    ...queryKeys.reinsurance.statementsOfAccount.all,
                    'list',
                    params,
                ] as const,
        },
        settlements: {
            all: ['reinsurance', 'settlements'] as const,
            list: (params: Record<string, unknown>) =>
                [
                    ...queryKeys.reinsurance.settlements.all,
                    'list',
                    params,
                ] as const,
        },
        riReceipts: {
            all: ['reinsurance', 'riReceipts'] as const,
            list: (params: Record<string, unknown>) =>
                [
                    ...queryKeys.reinsurance.riReceipts.all,
                    'list',
                    params,
                ] as const,
        },
        portfolioTransfers: {
            all: ['reinsurance', 'portfolioTransfers'] as const,
            list: (params: Record<string, unknown>) =>
                [
                    ...queryKeys.reinsurance.portfolioTransfers.all,
                    'list',
                    params,
                ] as const,
        },
        glEntries: {
            all: ['reinsurance', 'glEntries'] as const,
            list: (params: Record<string, unknown>) =>
                [
                    ...queryKeys.reinsurance.glEntries.all,
                    'list',
                    params,
                ] as const,
        },
        cashCalls: {
            all: ['reinsurance', 'cashCalls'] as const,
            list: (params: Record<string, unknown>) =>
                [
                    ...queryKeys.reinsurance.cashCalls.all,
                    'list',
                    params,
                ] as const,
        },
        // Masters
        productRiGroupMapping: {
            all: ['reinsurance', 'productRiGroupMapping'] as const,
        },
        brokers: {
            all: ['reinsurance', 'brokers'] as const,
        },
        reinsurers: {
            all: ['reinsurance', 'reinsurers'] as const,
        },
    },

    // ===== Config Module =====

    // Config Products (for Config module)
    configProducts: {
        all: ['configProducts'] as const,
        lists: () => [...queryKeys.configProducts.all, 'list'] as const,
        list: (filters: Record<string, unknown>) =>
            [...queryKeys.configProducts.all, 'list', filters] as const,
        details: () => [...queryKeys.configProducts.all, 'detail'] as const,
        detail: (productId: number) =>
            [...queryKeys.configProducts.all, 'detail', productId] as const,
        versions: (productId: number) =>
            [...queryKeys.configProducts.all, 'versions', productId] as const,
        configSteps: (productId: number, version?: number) =>
            [
                ...queryKeys.configProducts.all,
                'configSteps',
                productId,
                version,
            ] as const,
    },

    // Config Keywords
    configKeywords: {
        all: ['configKeywords'] as const,
        list: (productId: number, section?: string) =>
            [
                ...queryKeys.configKeywords.all,
                'list',
                productId,
                section,
            ] as const,
        values: (productId: number, keyword: string) =>
            [
                ...queryKeys.configKeywords.all,
                'values',
                productId,
                keyword,
            ] as const,
        dependencies: (productId: number, keyword?: string) =>
            [
                ...queryKeys.configKeywords.all,
                'dependencies',
                productId,
                keyword,
            ] as const,
        dependencyValues: (productId: number, keyword?: string) =>
            [
                ...queryKeys.configKeywords.all,
                'dependencyValues',
                productId,
                keyword,
            ] as const,
    },

    // Config Coverages
    configCoverages: {
        all: ['configCoverages'] as const,
        master: () => [...queryKeys.configCoverages.all, 'master'] as const,
        groups: () => [...queryKeys.configCoverages.all, 'groups'] as const,
        productMap: (productId: number) =>
            [
                ...queryKeys.configCoverages.all,
                'productMap',
                productId,
            ] as const,
    },

    // Config Risk Items
    configRiskItems: {
        all: ['configRiskItems'] as const,
        master: () => [...queryKeys.configRiskItems.all, 'master'] as const,
        coverageMap: (coverageCode: string) =>
            [
                ...queryKeys.configRiskItems.all,
                'coverageMap',
                coverageCode,
            ] as const,
        productMap: (productId: number) =>
            [
                ...queryKeys.configRiskItems.all,
                'productMap',
                productId,
            ] as const,
    },

    // Config Rate Tables
    configRateTables: {
        all: ['configRateTables'] as const,
        list: (productId: number) =>
            [...queryKeys.configRateTables.all, 'list', productId] as const,
        templates: () =>
            [...queryKeys.configRateTables.all, 'templates'] as const,
        data: (rateTableId: number) =>
            [...queryKeys.configRateTables.all, 'data', rateTableId] as const,
    },

    // Config Formulas
    configFormulas: {
        all: ['configFormulas'] as const,
        list: (productId: number) =>
            [...queryKeys.configFormulas.all, 'list', productId] as const,
        detail: (formulaId: number) =>
            [...queryKeys.configFormulas.all, 'detail', formulaId] as const,
        keywords: (productId: number) =>
            [...queryKeys.configFormulas.all, 'keywords', productId] as const,
    },

    // Config Validation Rules
    configValidationRules: {
        all: ['configValidationRules'] as const,
        list: (productId: number) =>
            [
                ...queryKeys.configValidationRules.all,
                'list',
                productId,
            ] as const,
        detail: (ruleId: number) =>
            [...queryKeys.configValidationRules.all, 'detail', ruleId] as const,
    },

    // Config UW Rates Tree
    configUWRates: {
        all: ['configUWRates'] as const,
        lobSubLobKeywords: () =>
            [...queryKeys.configUWRates.all, 'lobSubLobKeywords'] as const,
        allProducts: (companycode: string) =>
            [
                ...queryKeys.configUWRates.all,
                'allProducts',
                companycode,
            ] as const,
    },

    // Config Dashboard Stats
    configDashboard: {
        all: ['configDashboard'] as const,
        stats: () => [...queryKeys.configDashboard.all, 'stats'] as const,
        recentProducts: () =>
            [...queryKeys.configDashboard.all, 'recentProducts'] as const,
    },
} as const

// ===== Cache Time Constants =====
// Centralized cache timing for consistent behavior across the app
export const CACHE_TIMES = {
    /** Static config data - rarely changes (Products, LOBs) */
    STATIC: {
        staleTime: 30 * 60 * 1000, // 30 minutes
        gcTime: 60 * 60 * 1000, // 1 hour
    },
    /** Standard listing data - moderate change frequency */
    STANDARD: {
        staleTime: 5 * 60 * 1000, // 5 minutes
        gcTime: 15 * 60 * 1000, // 15 minutes
    },
    /** Financial data - needs freshness but can tolerate short cache */
    FINANCIAL: {
        staleTime: 2 * 60 * 1000, // 2 minutes
        gcTime: 10 * 60 * 1000, // 10 minutes
    },
    /** Workspace data - must be fresh for assignments */
    REALTIME: {
        staleTime: 30 * 1000, // 30 seconds
        gcTime: 5 * 60 * 1000, // 5 minutes
    },
    /** Dashboard data - needs freshness on tab focus, fast failure */
    DASHBOARD: {
        staleTime: 30 * 1000, // 30 seconds
        gcTime: 5 * 60 * 1000, // 5 minutes
        refetchOnWindowFocus: true, // Fresh data when user returns
        retry: 1, // Single retry for fast feedback
    },
    /** Detail views - can be cached longer */
    DETAIL: {
        staleTime: 10 * 60 * 1000, // 10 minutes
        gcTime: 30 * 60 * 1000, // 30 minutes
    },
    /** Long-lived data - rarely changes (bank names, IFSC data) */
    LONG: {
        staleTime: 30 * 60 * 1000, // 30 minutes
        gcTime: 60 * 60 * 1000, // 1 hour
    },
    /** Very long-lived data - almost never changes */
    VERY_LONG: {
        staleTime: 60 * 60 * 1000, // 1 hour
        gcTime: 24 * 60 * 60 * 1000, // 24 hours
    },
} as const
