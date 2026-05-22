/**
 * SaveCashDeposit Types
 */
import type {
    AccountType,
    CustomerType,
} from '@/types/financialInstruments.types'

export interface FormData {
    [key: string]: unknown
    accounttype: AccountType
    // Account holder details based on type
    agentid: string
    agentname: string
    customerid: string
    customername: string
    customertype: CustomerType | '' // Empty for initial/unselected state
    financierid: string
    financiername: string
    // PAN (key depends on account type: AGENTPAN / CUSTOMERPAN / FINANCIERPAN)
    pan: string
    // Account details
    effectivedate: string
    enddate: string
    currencycode: string
    limitamount: string
    thresholdamount: string
    // Intermediary details (required for CCD/FCD)
    intermediaryid: string
    intermediaryname: string
    // RM details (repeater)
    rmdetails: RMDetail[]
}

export interface RMDetail {
    id: string
    rmid: string
    rmname: string
}

export interface FormErrors {
    [key: string]: string | undefined
    agentid?: string
    agentname?: string
    customerid?: string
    customername?: string
    financierid?: string
    financiername?: string
    pan?: string
    effectivedate?: string
    limitamount?: string
    intermediaryid?: string
    intermediaryname?: string
}

export type { AccountType, CustomerType }
