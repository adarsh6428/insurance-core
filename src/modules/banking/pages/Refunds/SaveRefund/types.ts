/**
 * SaveRefund Types
 */
import type { BankDetailFormItem } from '@/modules/banking/components'

export type RefundSource = 'RCPT' | 'CD' | 'BG' | 'CL'
export type PayeeType = 'CUST' | 'AGNT' | 'FNCO' | 'OTHR'
export type PaymentMethod = 'NEFT' | 'RTGS' | 'CHEQ' | 'DD' | 'UPI'

// Re-export for convenience
export type { BankDetailFormItem }
export type BankDetail = BankDetailFormItem

export interface FormData {
    // Refund Details
    refundsource: RefundSource | ''
    effectivedate: string
    currencycode: string
    refundamount: string

    // Reference Details (conditional based on source)
    receiptid: string
    cashdepositaccountno: string
    creditlineaccountno: string
    bankguaranteeaccountno: string
    cdreceiptid: string // Receipt ID within CD (when ReceiptAllocationMethod=RECEIPT)

    // Payee Details
    payeetype: PayeeType | ''
    payeeid: string
    payeename: string

    // Payment Details
    paymentmethod: PaymentMethod | ''
    bankdetails: BankDetailFormItem[]

    // Auto-populated from source
    maxRefundAmount?: number
}

export interface FormErrors {
    [key: string]: string
}

export interface RefundSourceConfig {
    value: RefundSource
    label: string
    description: string
    referenceField: string
    referenceLabel: string
}
