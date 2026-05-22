/**
 * useReceiptsList - React Query hook for receipts listing with caching
 *
 * Features:
 * - Server-side pagination with cache per page
 * - Filter support with cache isolation
 * - Background refresh on stale
 * - Manual refresh capability
 * - Cache invalidation helpers
 */
import { useQuery, useQueryClient } from '@tanstack/react-query'

import { queryKeys, CACHE_TIMES } from '@/lib/queryClient'
import type { ReceiptPurpose } from '@/types/financialInstruments.types'
import type {
    ReceiptFilterParams,
    ReceiptInfoRequired,
    Receipt,
    ReceiptStatus,
    PaymentInstrument,
    PayerType,
    DueReferenceType,
} from '@/types/receipt.types'
import { getAllReceipts } from '@modules/banking/services/receiptService'

export interface UseReceiptsListParams {
    /** Current page number (1-based) */
    page?: number
    /** Items per page */
    pageSize?: number
    /** Status filter */
    status?: ReceiptStatus | ReceiptStatus[]
    /** Instrument type filter */
    instrument?: PaymentInstrument
    /** Instrument number filter */
    instrumentNo?: string
    /** Payer type filter */
    payerType?: PayerType
    /** Payer ID filter */
    payerId?: string
    /** Customer ID filter */
    customerId?: string
    /** Date range - from date (YYYY-MM-DD) */
    fromDate?: string
    /** Date range - to date (YYYY-MM-DD) */
    toDate?: string
    /** Minimum balance filter */
    minBalance?: number
    /** Policy ID filter */
    policyId?: string
    /** Proposal ID filter */
    proposalId?: string
    /** Endorsement ID filter */
    endorsementId?: string
    /** Purpose filter */
    purpose?: ReceiptPurpose
    /** Cash deposit account filter */
    cashDepositAccountNo?: string
    /** Bank guarantee filter */
    bankGuaranteeNo?: string
    /** Credit line account filter */
    creditLineAccountNo?: string
    /** Receipt mapping status filter */
    receiptMappingStatus?: string
    /** House bank code filter */
    houseBankCode?: string
    /** House bank name filter */
    houseBankName?: string
    /** House bank account number filter */
    houseBankAccountNumber?: string
    /** Intermediary ID filter */
    intermediaryId?: string
    /** Branch code filter */
    branchCode?: string
    /** Search term (receipt ID) */
    search?: string
    /** Generic source filter map (key = source type, value = source value) */
    gensource?: Record<string, string>
    /** Recon process status filter */
    reconProcessStatus?: string
    /** Recon hand-off status filter */
    reconHandOffStatus?: string
    /** Enable/disable the query */
    enabled?: boolean
}

export interface UseReceiptsListResult {
    /** List of receipts */
    receipts: Receipt[]
    /** Loading state */
    isLoading: boolean
    /** Fetching state (includes background refetch) */
    isFetching: boolean
    /** Error state */
    error: Error | null
    /** Is data stale */
    isStale: boolean
    /** Refetch function */
    refetch: () => Promise<void>
    /** Invalidate all receipts cache */
    invalidate: () => Promise<void>
    /** Invalidate specific receipt */
    invalidateReceipt: (receiptId: string) => Promise<void>
    /** Prefetch next page */
    prefetchNextPage: () => Promise<void>
}

/**
 * Default info required for list view - minimal data for performance
 */
const LIST_INFO_REQUIRED: ReceiptInfoRequired = {
    RECEIPTDETAILS: {},
    INSTRUMENTDETAILS: {},
    PAYERDETAILS: {},
}

/**
 * Hook to fetch receipts list with caching and server-side pagination
 */
export function useReceiptsList(
    params: UseReceiptsListParams = {}
): UseReceiptsListResult {
    const queryClient = useQueryClient()
    const {
        page = 1,
        pageSize = 25,
        status,
        instrument,
        instrumentNo,
        payerType,
        payerId,
        customerId,
        fromDate,
        toDate,
        minBalance,
        policyId,
        proposalId,
        endorsementId,
        purpose,
        cashDepositAccountNo,
        bankGuaranteeNo,
        creditLineAccountNo,
        receiptMappingStatus,
        houseBankCode,
        houseBankName,
        houseBankAccountNumber,
        intermediaryId,
        branchCode,
        search,
        gensource,
        reconProcessStatus,
        reconHandOffStatus,
        enabled = true,
    } = params

    // Build filter params for API
    const filters: ReceiptFilterParams = {
        STARTFROM: (page - 1) * pageSize,
        NOOFRECORD: pageSize,
        ...(status && { status: Array.isArray(status) ? status[0] : status }),
        ...(instrument && { instrument }),
        ...(instrumentNo && { instrumentno: instrumentNo }),
        ...(payerType && { payertype: payerType }),
        ...(payerId && { payerid: payerId }),
        ...(customerId && { customerid: customerId }),
        ...(fromDate && { fromdate: fromDate }),
        ...(toDate && { todate: toDate }),
        ...(minBalance !== undefined && { minbalance: minBalance }),
        ...(policyId && { policyid: policyId }),
        ...(proposalId && { proposalid: proposalId }),
        ...(endorsementId && { endorsementid: endorsementId }),
        ...(purpose && { purpose }),
        ...(cashDepositAccountNo && {
            cashdepositaccountno: cashDepositAccountNo,
        }),
        ...(bankGuaranteeNo && { bankguaranteeno: bankGuaranteeNo }),
        ...(creditLineAccountNo && {
            creditlineaccountno: creditLineAccountNo,
        }),
        ...(receiptMappingStatus && {
            receiptmappingstatus: receiptMappingStatus,
        }),
        ...(houseBankCode && { housebankcode: houseBankCode }),
        ...(houseBankName && { housebankname: houseBankName }),
        ...(houseBankAccountNumber && {
            housebankaccountnumber: houseBankAccountNumber,
        }),
        ...(intermediaryId && { intermediaryid: intermediaryId }),
        ...(branchCode && { branchcode: branchCode }),
        ...(search && { receiptid: search }),
        ...(gensource && Object.keys(gensource).length > 0 && { gensource }),
        ...(reconProcessStatus && { reconprocessstatus: reconProcessStatus }),
        ...(reconHandOffStatus && { ReconHandOffStatus: reconHandOffStatus }),
    }

    // Create stable query key
    const queryKey = queryKeys.receipts.list({
        page,
        pageSize,
        status,
        instrument,
        instrumentNo,
        payerType,
        payerId,
        customerId,
        fromDate,
        toDate,
        minBalance,
        policyId,
        proposalId,
        endorsementId,
        purpose,
        cashDepositAccountNo,
        bankGuaranteeNo,
        creditLineAccountNo,
        receiptMappingStatus,
        houseBankCode,
        houseBankName,
        houseBankAccountNumber,
        intermediaryId,
        branchCode,
        search,
        gensource,
        reconProcessStatus,
        reconHandOffStatus,
    })

    const infoRequired: ReceiptInfoRequired = {
        ...LIST_INFO_REQUIRED,
        ...((reconProcessStatus || reconHandOffStatus) && {
            RECONSTATUSDETAILS: {},
        }),
    }

    const query = useQuery({
        queryKey,
        queryFn: () => getAllReceipts(filters, infoRequired),
        enabled,
        ...CACHE_TIMES.FINANCIAL,
        // Keep previous data while fetching new page (smooth pagination)
        placeholderData: (previousData) => previousData,
    })

    // Refetch helper
    const refetch = async () => {
        await query.refetch()
    }

    // Invalidate all receipts cache
    const invalidate = async () => {
        await queryClient.invalidateQueries({
            queryKey: queryKeys.receipts.all,
        })
    }

    // Invalidate specific receipt (useful after update)
    const invalidateReceipt = async (receiptId: string) => {
        await queryClient.invalidateQueries({
            queryKey: queryKeys.receipts.detail(receiptId),
        })
        // Also invalidate lists to reflect changes
        await queryClient.invalidateQueries({
            queryKey: queryKeys.receipts.lists(),
        })
    }

    // Prefetch next page for smooth pagination
    const prefetchNextPage = async () => {
        const nextPageFilters = { ...filters, STARTFROM: page * pageSize }
        const nextQueryKey = queryKeys.receipts.list({
            ...params,
            page: page + 1,
        })

        await queryClient.prefetchQuery({
            queryKey: nextQueryKey,
            queryFn: () => getAllReceipts(nextPageFilters, LIST_INFO_REQUIRED),
            ...CACHE_TIMES.FINANCIAL,
        })
    }

    return {
        receipts: query.data ?? [],
        isLoading: query.isLoading,
        isFetching: query.isFetching,
        error: query.error,
        isStale: query.isStale,
        refetch,
        invalidate,
        invalidateReceipt,
        prefetchNextPage,
    }
}

/**
 * Hook to get a single receipt with caching
 */
export function useReceiptDetail(receiptId: string | null, enabled = true) {
    const queryClient = useQueryClient()

    const query = useQuery({
        queryKey: receiptId
            ? queryKeys.receipts.detail(receiptId)
            : ['receipts', 'detail', 'none'],
        queryFn: async () => {
            if (!receiptId) return null
            const { getReceiptById } =
                await import('@modules/banking/services/receiptService')
            return getReceiptById(receiptId)
        },
        enabled: enabled && !!receiptId,
        ...CACHE_TIMES.DETAIL,
    })

    const invalidate = async () => {
        if (receiptId) {
            await queryClient.invalidateQueries({
                queryKey: queryKeys.receipts.detail(receiptId),
            })
        }
    }

    return {
        receipt: query.data,
        isLoading: query.isLoading,
        isFetching: query.isFetching,
        error: query.error,
        refetch: query.refetch,
        invalidate,
    }
}

/**
 * Hook to fetch due references for a payer
 */
export function useDueReferences(
    payerId: string | null,
    referenceTypes: DueReferenceType[] = ['PROPOSAL', 'POLICY'],
    enabled = true,
    payerType?: string
) {
    return useQuery({
        queryKey: [
            'receipts',
            'dueReferences',
            payerId,
            referenceTypes,
            payerType,
        ],
        queryFn: async () => {
            if (!payerId) return []
            const { getDueReferencesForReceipt } =
                await import('@modules/banking/services/receiptService')
            return getDueReferencesForReceipt(
                payerId,
                referenceTypes,
                payerType
            )
        },
        enabled: enabled && !!payerId,
        ...CACHE_TIMES.FINANCIAL,
    })
}

export default useReceiptsList
