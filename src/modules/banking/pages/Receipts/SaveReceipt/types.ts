import type {
    PaymentInstrument,
    PayerType,
    DueReference,
    AllocationEntry,
} from '@/types/receipt.types'
import type { ReceiptSource } from '@/types/financialInstruments.types'

export type ReceiptPurpose =
    | 'NWBS'
    | 'RNWL'
    | 'ENDR'
    | 'CHDP'
    | 'BKGT'
    | 'CRLN'
    | 'REFU'
    | 'REIN'

export interface FormData {
    // Currency
    currencycode: string
    // Payer details
    payertype: PayerType | ''
    payerid: string
    payername: string
    // Customer details (shown when payer type is Agent)
    customerid: string
    customername: string
    // Receipt details
    effectivedate: string
    receivedamount: string
    // Source details
    source: ReceiptSource | ''
    branchcode: string
    intermediaryid: string
    // Instrument details
    instrument: PaymentInstrument
    instrumentno: string
    // Cheque/DD/EFTP date field (maps to chequedate/demanddraftdate/transferdate in API)
    instrumentdate: string
    // Bank details (for CHEQ/DD/EFTP)
    accountnumber: string
    bankname: string
    branchname: string
    ifsccode: string
    micrno: string
    // Payment Gateway fields
    pgmethod: string
    pgmid: string
    pgtid: string
    // EFT fields
    eftmethod: string
    // CD/BG/CL reference
    cashdepositaccountno: string
    bankguaranteeno: string
    creditlineaccountno: string
    // Cash denomination (key: denomination value, value: count)
    denomination: Record<string, number>
}

export interface FormErrors {
    [key: string]: string
}

export interface PayerTypeOption {
    value: PayerType
    label: string
    icon: React.ReactNode
}

export interface SourceOption {
    value: ReceiptSource
    label: string
    description: string
    icon: React.ReactNode
}

export interface InstrumentOption {
    value: PaymentInstrument
    label: string
    icon: React.ReactNode
    requiresDetails: boolean
}

export type {
    PaymentInstrument,
    PayerType,
    DueReference,
    AllocationEntry,
    ReceiptSource,
}
