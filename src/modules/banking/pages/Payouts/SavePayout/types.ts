// ===== Type Definitions =====
export type PayoutSource =
    | 'RFND'
    | 'SUSP'
    | 'CANC'
    | 'NGEN'
    | 'CLAI'
    | 'COMM'
    | 'REIN'
    | 'ACLO'
    | 'OTHR'
export type PayeeType =
    | 'CUST'
    | 'AGNT'
    | 'REIN'
    | 'FNCO'
    | 'OTHR'
    | 'INSD'
    | 'WKSP'
    | 'SRVY'
    | 'LEGL'
    | 'PROF'
    | 'INVS'
    | 'VEND'
    | 'BENE'
    | 'APPO'
    | 'NOMI'
export type PaymentMethod =
    | 'NEFT'
    | 'RTGS'
    | 'CHEQ'
    | 'DD'
    | 'UPI'
    | 'CHDP'
    | 'RECEIPT'
    | 'BTS'
    | 'IMPS'
    | 'DIRD'
    | 'SWFT'
    | 'EFTP'
export type SuspenseAccountType = 'RECEIPT' | 'POLICY' | 'PROPOSAL'
export type AccountType = 'CCD' | 'FCD' | 'ACD'
export type RefundSourceType = 'RCPT' | 'ACD' | 'CCD' | 'FCD' | 'BG' | 'CL'
export type PennyDropStatus = 'VRFD' | 'PEND' | 'FAIL' | ''

export interface PennyDropDetails {
    status: PennyDropStatus
    dateofexecution: string
}

export interface BankDetails {
    accountnumber: string
    ifsccode: string
    micrno: string
    branchname: string
    bankname: string
    isprimary: boolean
    pennydropdetails: PennyDropDetails
}

// Form state for bank details (with id for list management)
export interface BankDetailFormItem {
    [key: string]: unknown // Index signature for useArrayField compatibility
    id: string
    accountnumber: string
    ifsccode: string
    micrno: string
    branchname: string
    bankname: string
    isprimary: boolean
    pennydropstatus: PennyDropStatus
    pennydropdate: string
    /** True if verified via API (penny drop button), false if manually entered */
    pennydropverified?: boolean
}

export interface FormData {
    // Payout Details
    payoutsource: PayoutSource | ''
    effectivedate: string
    currencycode: string
    payoutamount: string

    // Reference Details (conditional)
    suspenseaccounttype: SuspenseAccountType | ''
    refundsourcetype: RefundSourceType | '' // For RFND payout source
    receiptid: string
    policyid: string
    proposalid: string
    endorsementid: string
    claimid: string
    intermediaryid: string
    reinsurercode: string
    treatyid: string
    accounttype: AccountType | ''
    cashdepositaccountno: string
    bankguaranteeaccountno: string // For RFND with BG source
    creditlineaccountno: string // For RFND with CL source
    claimpaymenttype: string // For CLAI payout source
    ispartialclaim: boolean // For CLAI payout source
    isreopenedclaim: boolean // For CLAI payout source
    commissionpaymenttype: string // For COMM payout source

    // Source Details
    source: string
    branchcode: string

    // Payee Details
    payeetype: PayeeType | ''
    payeeid: string
    payeename: string

    // Payment Details
    paymentmethod: PaymentMethod | ''
    eftsubmethod: string // Sub-method when EFT is selected (from EFTPMETHOD keyword)
    paymentcashdepositaccountno: string // For CHDP payment method
    bankdetails: BankDetailFormItem[]

    // Amount Split (key = AMOUNTSPLIT keyword value, value = amount string)
    amountsplit: Record<string, string>
}

export interface FormErrors {
    [key: string]: string
}

export interface PayoutSourceConfig {
    value: PayoutSource
    label: string
    icon: React.ElementType
    description: string
    color: string
}

export interface PayeeTypeConfig {
    value: PayeeType
    label: string
    icon: React.ElementType
}

export interface PaymentMethodConfig {
    value: PaymentMethod
    label: string
    icon: React.ElementType
    description: string
}
