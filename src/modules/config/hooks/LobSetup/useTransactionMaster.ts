/**
 * useTransactionMaster Hook
 * React Query hook for fetching transaction master data
 * Supports both LOB flow and Product flow
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from '@/utils/toast'

import { useAuthStore } from '@/store/authStore'

import {
    fetchAllTransactionInfo,
    fetchMasterKeywordValues,
    saveProductTransactionMap,
} from '../../services/LobSetup/transactionMasterService'
import {
    SaveProductTransactionItem,
    SaveProductTransactionPayload,
    TransactionMaster,
    GetMasterKeywordValuesParams,
} from '../../types/LobSetup'

/**
 * Hook to fetch financial type keywords (FIN, NONFIN, etc.)
 */
export function useFinancialTypes(params: GetMasterKeywordValuesParams) {
    return useQuery({
        queryKey: ['financialTypes', params],
        queryFn: () => fetchMasterKeywordValues(params),
        enabled:
            !!params.companycode &&
            !!params.lob &&
            params.keywordnames.length > 0,
    })
}

/**
 * Helper hook that combines both queries for the transaction master page.
 * - LOB flow: lobCode is set, transactions are filtered by LOB and optional Sub-LOB
 * - Product flow: lobCode is null, all transactions are fetched without LOB filter
 */
export function useTransactionMasterData(
    lobCode: string | null,
    _subLobCode?: string | null,
    companyCode?: string
) {
    const { selectedConfig } = useAuthStore()
    const selectedCompanyCode = companyCode || selectedConfig?.companycode || ''
    const selectedAppCode = selectedConfig?.appcode || 'INSURANCEAPP'

    // Fetch transactions via GetAllTransactionInfo
    // LOB flow: pass lob/sublob for server-side filtering
    // Product flow: omit lob/sublob to get all transactions
    const transactionsQuery = useQuery({
        queryKey: [
            'transactionMasters',
            {
                companycode: selectedCompanyCode,
            },
        ],
        queryFn: () =>
            fetchAllTransactionInfo({
                companycode: selectedCompanyCode,
            }),
        enabled: !!selectedCompanyCode,
    })

    // Fetch financial types
    const financialTypesQuery = useFinancialTypes({
        companycode: selectedCompanyCode,
        lob: lobCode || null,
        keywordnames: ['PRODUCTTRANSACTION'],
        appcode: selectedAppCode,
    })

    return {
        transactions: transactionsQuery.data || [],
        financialTypes: financialTypesQuery.data || [],
        isLoading: transactionsQuery.isLoading || financialTypesQuery.isLoading,
        error: transactionsQuery.error || financialTypesQuery.error,
        refetch: () => {
            transactionsQuery.refetch()
            financialTypesQuery.refetch()
        },
    }
}

/**
 * Mutation hook to save product transaction mapping
 */
export function useSaveProductTransactionMap(
    activeLob: string | null,
    activeSubLob?: string | null
) {
    const queryClient = useQueryClient()
    const { user, selectedConfig } = useAuthStore()

    return useMutation({
        mutationFn: (selectedItems: TransactionMaster[]) => {
            const productId = selectedConfig?.productid
                ? Number(selectedConfig.productid)
                : null

            const payload: SaveProductTransactionPayload = {
                producttransactionmap: selectedItems.map(
                    (item): SaveProductTransactionItem => ({
                        productid: productId,
                        transactioncode: item.transactioncode,
                        status: item.status || 'CMPL',
                        LOB: activeLob || null,
                        sublob: activeSubLob || item.sublob || null,
                        companycode: selectedConfig?.companycode || 'TESTING',
                        regcode: selectedConfig?.regcode || 'TESTING',
                        addedby:
                            user?.email?.split('@')[0] || user?.id || 'admin',
                    })
                ),
                companycode: selectedConfig?.companycode || 'TESTING',
                appcode: selectedConfig?.appcode || 'INSURANCEAPP',
            }
            return saveProductTransactionMap(payload)
        },
        onSuccess: () => {
            toast.success('Transactions mapped successfully')
            // Invalidate transaction masters query to refresh any related lists
            queryClient.invalidateQueries({
                queryKey: ['transactionMasters'],
            })
        },
        onError: (error: Error) => {
            const message = error?.message || 'Failed to map transactions'
            toast.error(message)
        },
    })
}
