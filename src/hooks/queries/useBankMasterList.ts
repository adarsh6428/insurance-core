/**
 * useBankMasterList - React Query hook for bank master listing
 * Server-side pagination via STARTFROM/NOOFRECORD (when no column filters active).
 * Server-side filtering via UPPERCASE keys (IFSCCODE, BANKNAME, etc.)
 * Note: STARTFROM/NOOFRECORD cannot be combined with column filters in GetBankMaster.
 */
import { useQuery, useQueryClient } from '@tanstack/react-query'

import { queryKeys, CACHE_TIMES } from '@/lib/queryClient'
import {
    getAllBankMasters,
    type IBankMasterFilterParams,
} from '@modules/banking/services/bankMasterService'
import type { BankMaster } from '@/hooks/queries/useIfscLookup'

export interface UseBankMasterListParams {
    /** 1-based page number (default: 1) */
    page?: number
    /** Items per page (default: 25) */
    pageSize?: number
    /** IFSC code filter */
    ifsccode?: string
    /** Bank name filter */
    bankname?: string
    /** Branch name filter */
    branchname?: string
    /** STD code filter */
    stdcode?: string
    /** Enable/disable the query */
    enabled?: boolean
}

export interface UseBankMasterListResult {
    bankMasters: BankMaster[]
    isLoading: boolean
    isFetching: boolean
    error: Error | null
    invalidate: () => Promise<void>
}

export function useBankMasterList(
    params: UseBankMasterListParams = {}
): UseBankMasterListResult {
    const queryClient = useQueryClient()
    const {
        page = 1,
        pageSize = 25,
        ifsccode,
        bankname,
        branchname,
        stdcode,
        enabled = true,
    } = params

    // Column filters cannot be combined with STARTFROM/NOOFRECORD in GetBankMaster
    const hasColumnFilters = !!(ifsccode || bankname || branchname || stdcode)

    const filters: IBankMasterFilterParams = {
        // Only include pagination when no column filters are active
        ...(!hasColumnFilters && {
            STARTFROM: (page - 1) * pageSize,
            NOOFRECORD: pageSize,
        }),
        ...(ifsccode && { IFSCCODE: ifsccode }),
        ...(bankname && { BANKNAME: bankname }),
        ...(branchname && { BRANCHNAME: branchname }),
        ...(stdcode && { STDCODE: stdcode }),
    }

    const queryKey = queryKeys.bankMaster.list({
        page,
        pageSize,
        ifsccode,
        bankname,
        branchname,
        stdcode,
    })

    const query = useQuery({
        queryKey,
        queryFn: () => getAllBankMasters(filters),
        enabled,
        ...CACHE_TIMES.STANDARD,
        placeholderData: (previousData) => previousData,
    })

    const invalidate = async () => {
        await queryClient.invalidateQueries({
            queryKey: queryKeys.bankMaster.all,
        })
    }

    return {
        bankMasters: query.data ?? [],
        isLoading: query.isLoading,
        isFetching: query.isFetching,
        error: query.error,
        invalidate,
    }
}
