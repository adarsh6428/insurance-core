/**
 * Shared Payment Types
 * Used across Quote Payment, Financial Account Add Funds, and Receipt creation
 */

// Payment method types
export type PaymentMethodType =
    | 'gateway'
    | 'acd'
    | 'ccd'
    | 'cheque'
    | 'neft'
    | 'cash'

// Payment purpose - determines API flow
export type PaymentPurpose =
    | 'NBWS' // New Business - savePaymentInfo -> saveProposal -> issuePolicy
    | 'ADD_FUNDS' // Financial Account - AddFinancialAccountFunds
    | 'RECEIPT' // Receipt - SaveReceipt
    | 'ENDORSEMENT' // Endorsement - parent handles saveReceipt + submitEndorsement

// Display mode
export type PaymentMode = 'page' | 'modal'

export interface PaymentMethodConfig {
    id: PaymentMethodType
    icon: React.ElementType
    labelKey: string
    descKey: string
    processingTime: string
    available: boolean
}

export interface PaymentDetails {
    paymentMethod?: PaymentMethodType
    // Gateway details
    cardNumber?: string
    cardHolderName?: string
    expiryMonth?: string
    expiryYear?: string
    cvv?: string
    // Bank details
    bankName?: string
    upiId?: string
    // Cheque/NEFT details
    chequeNumber?: string
    chequeDate?: string
    chequeBankName?: string
    bankAccountNumber?: string
    ifscCode?: string
    micrNumber?: string
    // Agent/Branch details
    agentCode?: string
    agentName?: string
    branchCode?: string
    branchName?: string
    depositDate?: string
    referenceNumber?: string
    // Source Details
    source?: string
    intermediaryid?: string
    // Transaction details
    transactionId?: string
    paymentStatus?: 'pending' | 'success' | 'failed' | ''
    // Razorpay gateway details (set by PaymentContainer after gateway success)
    razorpayPaymentId?: string
    razorpayOrderId?: string
}

export interface DepositAccount {
    id: string
    accountNumber: string
    name: string
    balance: number
}

// Props for PaymentContainer
export interface PaymentContainerProps {
    /** Display mode - page (full) or modal (compact) */
    mode: PaymentMode
    /** Purpose determines which API flow to use */
    purpose: PaymentPurpose
    /** Amount to be paid/deposited */
    amount: number
    /** Currency code */
    currencyCode?: string
    /** Which payment methods to show (defaults to all) */
    availableMethods?: PaymentMethodType[]
    /** Current payment details */
    paymentDetails?: PaymentDetails
    /** Callback when payment details change */
    onPaymentChange?: (details: PaymentDetails) => void
    /** Callback on successful payment/submission */
    onSuccess?: (result: PaymentResult) => void
    /** Callback on error */
    onError?: (error: string) => void
    /** For NBWS: quotation/proposal data */
    transactionData?: {
        quotationId?: string
        proposalId?: string
        policyId?: string
        proposerName?: string
    }
    /** For ADD_FUNDS: account data */
    accountData?: {
        accountType: string
        accountId: string
    }
    /** Custom submit button label */
    submitLabel?: string
    /** Show/hide notes section */
    showNotes?: boolean
    /** Additional remarks field */
    remarks?: string
    onRemarksChange?: (remarks: string) => void
}

export interface PaymentResult {
    success: boolean
    transactionId?: string
    message?: string
    data?: Record<string, unknown>
}

declare global {
    interface Window {
        Razorpay: unknown
    }
}
