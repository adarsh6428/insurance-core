/**
 * useIfscLookup - Hook for IFSC code lookup
 * Fetches bank details from GetBankMaster API when a valid IFSC code is entered
 *
 * useBankNames - Hook to fetch unique bank names for dropdown
 */
import { useState, useCallback } from 'react'
import { useQuery } from '@tanstack/react-query'
import apiClient, { getSelectedConfig } from '@/utils/apiClient'
import { API_ENDPOINTS } from '@/constants/api'
import { CACHE_TIMES } from '@/lib/queryClient'

// Bank master DTO from GetBankMaster API
export interface BankMaster {
    id: number
    bankname: string
    branchname: string
    address: string
    city: string
    district: string
    statename: string
    pincode: string | null
    stdcode: string | null
    contactnumber: string | null
    ifsccode: string
    micrcode: string | null
    swiftcode: string | null
    status: string
    regcode: string
    companycode: string
}

interface UseIfscLookupResult {
    /** Fetched bank data */
    data: BankMaster | null
    /** Loading state */
    isLoading: boolean
    /** Error message if lookup failed */
    error: string | null
    /** Lookup function - call with IFSC code */
    lookup: (ifscCode: string) => Promise<BankMaster | null>
    /** Reset state */
    reset: () => void
}

/**
 * Hook for looking up bank details from IFSC code
 * @example
 * const { data, isLoading, lookup } = useIfscLookup();
 *
 * // On IFSC input blur or change
 * const handleIfscBlur = async (ifsc: string) => {
 *   if (ifsc.length === 11) {
 *     const result = await lookup(ifsc);
 *     if (result) {
 *       setBankName(result.bankname || '');
 *       setBranchName(result.branchname || '');
 *     }
 *   }
 * };
 */
export const useIfscLookup = (): UseIfscLookupResult => {
    const [data, setData] = useState<BankMaster | null>(null)
    const [isLoading, setIsLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const lookup = useCallback(
        async (ifscCode: string): Promise<BankMaster | null> => {
            // Validate IFSC format (11 characters, alphanumeric)
            const trimmed = ifscCode.trim().toUpperCase()
            if (trimmed.length !== 11) {
                setError('IFSC code must be 11 characters')
                return null
            }

            setIsLoading(true)
            setError(null)

            try {
                const { companycode } = getSelectedConfig()

                const response = await apiClient.post(
                    API_ENDPOINTS.BANK_MASTER.GET_ALL,
                    {
                        companycode,
                        filterparam: {
                            ifsccode: trimmed,
                        },
                    },
                    { suppressToast: true }
                )

                // API returns { response: [...] } with array of matching banks
                const responseData = response.data?.response || response.data
                const banks = Array.isArray(responseData) ? responseData : null
                const bank = banks && banks.length > 0 ? banks[0] : null

                if (bank && (bank.ifsccode || bank.bankname)) {
                    setData(bank)
                    return bank
                } else {
                    setError('IFSC code not found')
                    setData(null)
                    return null
                }
            } catch (err) {
                setError('Failed to lookup IFSC code')
                setData(null)
                return null
            } finally {
                setIsLoading(false)
            }
        },
        []
    )

    const reset = useCallback(() => {
        setData(null)
        setError(null)
        setIsLoading(false)
    }, [])

    return {
        data,
        isLoading,
        error,
        lookup,
        reset,
    }
}

export default useIfscLookup

// ===== Bank Names Hook =====

/** Query key for bank names */
export const bankNamesQueryKey = ['bankmaster', 'names'] as const

/** Fetch function for bank names */
const fetchBankNames = async (): Promise<string[]> => {
    const response = await apiClient.post(
        API_ENDPOINTS.BANK_MASTER.GET_ALL,
        {
            filterparam: {},
            selector: ['bankname'],
            groupbyselector: ['bankname'],
        },
        { suppressToast: true }
    )

    const responseData = response.data?.response || response.data
    const banks = Array.isArray(responseData) ? responseData : []

    return banks
        .map((b: { bankname?: string }) => b.bankname)
        .filter((name: string | undefined): name is string =>
            Boolean(name && name.trim())
        )
        .sort((a: string, b: string) => a.localeCompare(b))
}

interface UseBankNamesResult {
    bankNames: string[]
    isLoading: boolean
    error: string | null
    refetch: () => void
}

/**
 * Hook for fetching unique bank names for dropdown
 * Uses React Query for caching - bank names are cached for 30 minutes
 */
export const useBankNames = (): UseBankNamesResult => {
    const query = useQuery({
        queryKey: bankNamesQueryKey,
        queryFn: fetchBankNames,
        staleTime: CACHE_TIMES.LONG.staleTime,
        gcTime: CACHE_TIMES.VERY_LONG.gcTime,
    })

    return {
        bankNames: query.data ?? [],
        isLoading: query.isLoading,
        error: query.error ? 'Failed to fetch bank names' : null,
        refetch: query.refetch,
    }
}
