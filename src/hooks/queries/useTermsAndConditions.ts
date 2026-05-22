import { useQuery } from '@tanstack/react-query'
import {
    getTermsAndConditions,
    GetQuotPolTermCondition,
    type GetTermsAndConditionsParams,
} from '@/services/termsAndConditionsService'
import { queryKeys } from '@/lib/queryClient'
import type { UseAdditionalTermsAndConditionsOptions } from '@/types/TermsAndConditions.types'

/** Options for useTermsAndConditions hook */
export interface UseTermsAndConditionsOptions {
    companycode: string
    rolecode: string
    lob?: string
    sublob?: string
    productid?: number
}

/**
 * Hook to fetch Terms & Conditions master data with caching
 * Master terms data is cached for 30 minutes (config data rarely changes)
 */
export const useTermsAndConditions = ({
    companycode,
    rolecode,
    lob,
    sublob,
    productid,
}: UseTermsAndConditionsOptions) => {
    const params: GetTermsAndConditionsParams = {
        companycode,
        rolecode,
        lob,
        sublob,
        productid,
    }

    return useQuery({
        queryKey: queryKeys.termsAndConditions.list(params),
        queryFn: () => getTermsAndConditions(params),
        staleTime: 30 * 60 * 1000, // 30 minutes - Master terms don't change often
        gcTime: 60 * 60 * 1000, // 1 hour - keep in cache even when unused
    })
}

/**
 * Hook to fetch quotation-specific Terms & Conditions
 * Shorter cache time as this is quotation-specific data
 * Only fetches when quotationid is provided
 */
export const useAdditionalTermsAndConditions = ({
    companycode,
    quotationid,
    filterparam,
    userid,
}: UseAdditionalTermsAndConditionsOptions) => {
    return useQuery({
        queryKey: [
            ...queryKeys.termsAndConditions.additional({
                companycode,
                quotationid,
                filterparam,
                userid,
            }),
        ],
        queryFn: () =>
            GetQuotPolTermCondition(
                companycode,
                quotationid,
                filterparam,
                userid
            ),
        enabled: !!quotationid, // Only fetch when quotationid exists
        staleTime: 5 * 60 * 1000, // 5 minutes - quotation data may change
        gcTime: 15 * 60 * 1000, // 15 minutes
    })
}
