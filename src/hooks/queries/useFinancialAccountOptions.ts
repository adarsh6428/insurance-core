/**
 * useFinancialAccountOptions - Fetch financial accounts for dropdown selection
 *
 * Used in receipt forms to select Cash Deposit / Bank Guarantee / Credit Line accounts
 * based on payer ID and payment instrument type.
 */
import { useQuery } from '@tanstack/react-query'

import { formatCurrencyByCode } from '@/constants/currency'
import { CACHE_TIMES } from '@/lib/queryClient'
import type {
    CashDeposit,
    BankGuarantee,
    CreditLine,
    AccountType,
    PaymentInstrument,
    PayerType,
} from '@/types/financialInstruments.types'
import {
    getAllCashDeposits,
    getAllBankGuarantees,
    getAllCreditLines,
} from '@modules/banking/services/financialInstrumentsService'

export interface AccountOption {
    value: string
    label: string
    balance: number
    currencyCode: string
    status: string
    /** Additional display info */
    description?: string
}

export interface UseFinancialAccountOptionsParams {
    /** Payer ID (accountholderid for API) */
    payerId?: string
    /** Payer type to determine account type */
    payerType?: PayerType | ''
    /** Selected payment instrument (CHDP, BKGT, CRLN) */
    instrument?: PaymentInstrument | ''
    /** Enable/disable the query */
    enabled?: boolean
}

export interface UseFinancialAccountOptionsResult {
    /** Account options for dropdown */
    options: AccountOption[]
    /** Loading state */
    isLoading: boolean
    /** Error state */
    error: Error | null
}

/**
 * Map payer type to cash deposit account type
 * AGNT (Agent) -> ACD (Agent Cash Deposit)
 * CUST (Customer) -> CCD (Customer Cash Deposit)
 * REIN (Reinsurance) -> CCD (use customer type)
 * OTHR (Other) -> CCD (use customer type)
 */
function getAccountTypeFromPayerType(
    payerType: PayerType | '' | undefined
): AccountType | null {
    switch (payerType) {
        case 'AGNT':
            return 'ACD'
        case 'CUST':
        case 'REIN':
        case 'OTHR':
            return 'CCD'
        default:
            return null
    }
}

/**
 * Hook to fetch financial account options for dropdown
 */
export function useFinancialAccountOptions(
    params: UseFinancialAccountOptionsParams
): UseFinancialAccountOptionsResult {
    const { payerId, payerType, instrument, enabled = true } = params

    // Determine which API to call based on instrument type
    const isCashDeposit = instrument === 'CHDP'
    const isBankGuarantee = instrument === 'BKGT'
    const isCreditLine = instrument === 'CRLN'
    const isValidInstrument = isCashDeposit || isBankGuarantee || isCreditLine

    // Get account type for cash deposits
    const accountType = isCashDeposit
        ? getAccountTypeFromPayerType(payerType)
        : null

    // Query should only run when we have valid inputs
    const shouldFetch =
        enabled &&
        isValidInstrument &&
        !!payerId &&
        (isCashDeposit ? !!accountType : true)

    // Create query key
    const queryKey = ['financialAccountOptions', instrument, payerId, payerType]

    const query = useQuery({
        queryKey,
        queryFn: async (): Promise<AccountOption[]> => {
            if (!payerId) return []

            if (isCashDeposit && accountType) {
                // Fetch cash deposits
                const deposits = await getAllCashDeposits(
                    {
                        ACCOUNTTYPE: accountType,
                        ACCOUNTHOLDERID: payerId,
                        STATUS: 'ACTV', // Only active accounts
                    },
                    { ACCOUNTHOLDERDETAILS: {} }
                )

                return deposits.map((deposit: CashDeposit) => ({
                    value: deposit.cashdepositaccountno,
                    label: `${deposit.cashdepositaccountno} (${formatCurrencyByCode(deposit.balanceamount, deposit.currencycode)})`,
                    balance: deposit.balanceamount,
                    currencyCode: deposit.currencycode,
                    status: deposit.status,
                    description: `Balance: ${formatCurrencyByCode(deposit.balanceamount, deposit.currencycode)}`,
                }))
            }

            if (isBankGuarantee) {
                // Fetch bank guarantees - uses ACCOUNTHOLDERID for filtering
                const guarantees = await getAllBankGuarantees(
                    {
                        ACCOUNTHOLDERID: payerId,
                        status: 'ACTV',
                    },
                    { ACCOUNTHOLDERDETAILS: {} }
                )

                return guarantees.map((bg: BankGuarantee) => ({
                    value: bg.bankguaranteeno,
                    label: `${bg.bankguaranteeno} (${formatCurrencyByCode(bg.balanceamount, bg.currencycode)})`,
                    balance: bg.balanceamount,
                    currencyCode: bg.currencycode,
                    status: bg.status,
                    description: `Balance: ${formatCurrencyByCode(bg.balanceamount, bg.currencycode)}`,
                }))
            }

            if (isCreditLine) {
                // Fetch credit lines - uses ACCOUNTHOLDERID for filtering
                const creditLines = await getAllCreditLines(
                    {
                        ACCOUNTHOLDERID: payerId,
                        STATUS: 'ACTV',
                    },
                    { ACCOUNTHOLDERDETAILS: {} }
                )

                return creditLines.map((cl: CreditLine) => ({
                    value: cl.creditlineaccountno,
                    label: `${cl.creditlineaccountno} (${formatCurrencyByCode(cl.balanceamount, cl.currencycode)})`,
                    balance: cl.balanceamount,
                    currencyCode: cl.currencycode,
                    status: cl.status,
                    description: `Balance: ${formatCurrencyByCode(cl.balanceamount, cl.currencycode)}`,
                }))
            }

            return []
        },
        enabled: shouldFetch,
        ...CACHE_TIMES.FINANCIAL,
    })

    return {
        options: query.data ?? [],
        isLoading: query.isLoading,
        error: query.error,
    }
}

export default useFinancialAccountOptions
