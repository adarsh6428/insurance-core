/**
 * SaveRefund Constants
 */
import React from 'react'
import {
    Receipt,
    User,
    Briefcase,
    Building2,
    Landmark,
    CreditCard,
    Users,
    ArrowDownToLine,
    Send,
    FileCheck,
    FileText,
} from 'lucide-react'
import type { PayeeType, PaymentMethod, RefundSourceConfig } from './types'

// Refund source configurations
export const REFUND_SOURCES: (RefundSourceConfig & {
    icon: React.ElementType
})[] = [
    {
        value: 'RCPT',
        label: 'Receipt',
        icon: Receipt,
        description: 'Refund from Receipt',
        referenceField: 'receiptid',
        referenceLabel: 'Receipt ID',
    },
    {
        value: 'CD',
        label: 'Cash Deposit',
        icon: Briefcase,
        description: 'Cash Deposit',
        referenceField: 'cashdepositaccountno',
        referenceLabel: 'CD Account No',
    },
    {
        value: 'BG',
        label: 'Bank Guarantee',
        icon: Landmark,
        description: 'Bank Guarantee',
        referenceField: 'bankguaranteeaccountno',
        referenceLabel: 'BG Account No',
    },
    {
        value: 'CL',
        label: 'Credit Line',
        icon: CreditCard,
        description: 'Credit Line',
        referenceField: 'creditlineaccountno',
        referenceLabel: 'CL Account No',
    },
]

// Refund source colors - imported from centralized location
export { REFUND_SOURCE_COLORS } from '@/modules/banking/constants/entityColors'

// Payee type configurations
export const PAYEE_TYPES: {
    value: PayeeType
    label: string
    icon: React.ElementType
    description: string
}[] = [
    {
        value: 'CUST',
        label: 'Customer',
        icon: User,
        description: 'Individual customer',
    },
    {
        value: 'AGNT',
        label: 'Agent',
        icon: Briefcase,
        description: 'Insurance agent',
    },
    {
        value: 'FNCO',
        label: 'Financier',
        icon: Landmark,
        description: 'Financial institution',
    },
    { value: 'OTHR', label: 'Other', icon: Users, description: 'Other payee' },
]

// PAYEE_TYPE_COLORS imported from centralized location
export { PAYEE_TYPE_COLORS } from '@/modules/banking/constants/entityColors'

// Payment method configurations
export const PAYMENT_METHODS: {
    value: PaymentMethod
    label: string
    icon: React.ElementType
    description: string
}[] = [
    {
        value: 'NEFT',
        label: 'NEFT',
        icon: ArrowDownToLine,
        description: 'National Electronic Funds Transfer',
    },
    {
        value: 'RTGS',
        label: 'RTGS',
        icon: Send,
        description: 'Real Time Gross Settlement',
    },
    {
        value: 'CHEQ',
        label: 'Cheque',
        icon: FileCheck,
        description: 'Bank Cheque',
    },
    {
        value: 'DD',
        label: 'Demand Draft',
        icon: FileText,
        description: 'Bank DD',
    },
    {
        value: 'UPI',
        label: 'UPI',
        icon: CreditCard,
        description: 'Unified Payments Interface',
    },
]

// PAYMENT_METHOD_COLORS imported from centralized location
export { PAYMENT_METHOD_COLORS } from '@/modules/banking/constants/entityColors'

// Input styling constants
export const inputClass = 'input-base'
export const inputErrorClass = 'input-error'
export const inputDisabledClass =
    'bg-slate-100 dark:bg-slate-700 cursor-not-allowed'
