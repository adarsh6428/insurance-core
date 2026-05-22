/**
 * useRefundSourceDetails - Fetches source entity details for auto-populating payee info
 * When a source type is selected and reference ID is entered/prefilled,
 * calls the appropriate API to get payee type/id/name and max refund amount.
 */
import { useState, useEffect, useCallback, useRef } from 'react'

import { extractPayerFromAccountHolder } from '@/utils/financeUtils'
import {
    getReceiptById,
    getCashDepositById,
    getBankGuaranteeById,
    getCreditLineById,
} from '@modules/banking/services/financialInstrumentsService'

import type { RefundSource, PayeeType } from './types'

export interface SourceDetails {
    payeetype: PayeeType
    payeeid: string
    payeename: string
    maxRefundAmount: number
    currencycode: string
}

interface UseRefundSourceDetailsParams {
    source: RefundSource | ''
    referenceId: string
    enabled?: boolean
}

interface UseRefundSourceDetailsResult {
    sourceDetails: SourceDetails | null
    isLoading: boolean
    error: Error | null
    refetch: () => void
}

// Cache to avoid re-fetching same ID
const cache = new Map<string, SourceDetails>()

function getCacheKey(source: string, referenceId: string): string {
    return `${source}:${referenceId}`
}

/**
 * Fetch receipt details and map to source details
 */
async function fetchReceiptDetails(receiptId: string): Promise<SourceDetails> {
    const receipt = await getReceiptById(receiptId, {
        RECEIPTDETAILS: {},
        PAYERDETAILS: {},
    })

    if (!receipt) {
        throw new Error(`Receipt ${receiptId} not found`)
    }

    const payer = receipt.payerdetails
    return {
        payeetype: (payer?.payertype as PayeeType) ?? '',
        payeeid: payer?.payerid || '',
        payeename: payer?.payername || '',
        maxRefundAmount: receipt.balanceamount ?? 0,
        currencycode: receipt.currencycode ?? '',
    }
}

/**
 * Fetch cash deposit details and map to source details
 */
async function fetchCashDepositDetails(
    accountNo: string
): Promise<SourceDetails> {
    const deposit = await getCashDepositById(accountNo, undefined, {
        ACCOUNTDETAILS: {},
        ACCOUNTHOLDERDETAILS: {},
    })

    if (!deposit) {
        throw new Error(`Cash deposit ${accountNo} not found`)
    }

    const payer = extractPayerFromAccountHolder(
        deposit.accounttype,
        deposit.accountholderdetails
    )

    return {
        payeetype: payer.payertype as PayeeType,
        payeeid: payer.payerid,
        payeename: payer.payername,
        maxRefundAmount: deposit.balanceamount ?? 0,
        currencycode: deposit.currencycode ?? '',
    }
}

/**
 * Fetch bank guarantee details and map to source details
 */
async function fetchBankGuaranteeDetails(
    guaranteeNo: string
): Promise<SourceDetails> {
    const guarantee = await getBankGuaranteeById(guaranteeNo, {
        ACCOUNTDETAILS: {},
        ACCOUNTHOLDERDETAILS: {},
    })

    if (!guarantee) {
        throw new Error(`Bank guarantee ${guaranteeNo} not found`)
    }

    const payer = extractPayerFromAccountHolder(
        'BKGT',
        guarantee.accountholderdetails
    )
    return {
        payeetype: payer.payertype as PayeeType,
        payeeid: payer.payerid,
        payeename: payer.payername,
        maxRefundAmount:
            (guarantee.balanceamount ?? 0) - (guarantee.limitamount ?? 0),
        currencycode: guarantee.currencycode ?? '',
    }
}

/**
 * Fetch credit line details and map to source details
 */
async function fetchCreditLineDetails(
    accountNo: string
): Promise<SourceDetails> {
    const creditLine = await getCreditLineById(accountNo, {
        ACCOUNTDETAILS: {},
        ACCOUNTHOLDERDETAILS: {},
    })

    if (!creditLine) {
        throw new Error(`Credit line ${accountNo} not found`)
    }

    const payer = extractPayerFromAccountHolder(
        'CRLN',
        creditLine.accountholderdetails
    )
    return {
        payeetype: payer.payertype as PayeeType,
        payeeid: payer.payerid,
        payeename: payer.payername,
        maxRefundAmount:
            (creditLine.balanceamount ?? 0) - (creditLine.limitamount ?? 0),
        currencycode: creditLine.currencycode ?? '',
    }
}

/**
 * Hook to fetch source entity details for auto-populating refund payee fields
 */
export const useRefundSourceDetails = ({
    source,
    referenceId,
    enabled = true,
}: UseRefundSourceDetailsParams): UseRefundSourceDetailsResult => {
    const [sourceDetails, setSourceDetails] = useState<SourceDetails | null>(
        null
    )
    const [isLoading, setIsLoading] = useState(false)
    const [error, setError] = useState<Error | null>(null)
    const abortRef = useRef(false)
    const lastFetchKey = useRef('')

    const fetchSourceDetails = useCallback(async () => {
        if (!source || !referenceId || !enabled) return

        const cacheKey = getCacheKey(source, referenceId)

        // Skip if same fetch already done
        if (cacheKey === lastFetchKey.current) return

        // Check cache
        const cached = cache.get(cacheKey)
        if (cached) {
            setSourceDetails(cached)
            lastFetchKey.current = cacheKey
            return
        }

        abortRef.current = false
        setIsLoading(true)
        setError(null)

        try {
            let details: SourceDetails

            switch (source) {
                case 'RCPT':
                    details = await fetchReceiptDetails(referenceId)
                    break
                case 'CD': {
                    details = await fetchCashDepositDetails(referenceId)
                    break
                }
                case 'BG':
                    details = await fetchBankGuaranteeDetails(referenceId)
                    break
                case 'CL':
                    details = await fetchCreditLineDetails(referenceId)
                    break
                default:
                    throw new Error(`Unknown source type: ${source}`)
            }

            if (!abortRef.current) {
                cache.set(cacheKey, details)
                setSourceDetails(details)
                lastFetchKey.current = cacheKey
            }
        } catch (err) {
            if (!abortRef.current) {
                setError(
                    err instanceof Error
                        ? err
                        : new Error('Failed to fetch source details')
                )
                setSourceDetails(null)
            }
        } finally {
            if (!abortRef.current) {
                setIsLoading(false)
            }
        }
    }, [source, referenceId, enabled])

    // Auto-fetch when source and referenceId are both set (e.g., from URL prefill)
    useEffect(() => {
        if (source && referenceId && enabled) {
            const cacheKey = getCacheKey(source, referenceId)
            if (cacheKey !== lastFetchKey.current) {
                fetchSourceDetails()
            }
        }
    }, [source, referenceId, enabled, fetchSourceDetails])

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            abortRef.current = true
        }
    }, [])

    return {
        sourceDetails,
        isLoading,
        error,
        refetch: fetchSourceDetails,
    }
}
