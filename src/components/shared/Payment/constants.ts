/**
 * Shared Payment Constants
 */
import {
    CreditCard,
    Building2,
    Landmark,
    FileText,
    Banknote,
    User,
} from 'lucide-react'
import type {
    PaymentMethodConfig,
    DepositAccount,
    PaymentMethodType,
} from './types'

// Payment methods configuration
export const PAYMENT_METHODS: PaymentMethodConfig[] = [
    {
        id: 'gateway',
        icon: CreditCard,
        labelKey: 'payment.methods.gateway.label',
        descKey: 'payment.methods.gateway.desc',
        processingTime: 'instant',
        available: true,
    },
    {
        id: 'acd',
        icon: User,
        labelKey: 'payment.methods.acd.label',
        descKey: 'payment.methods.acd.desc',
        processingTime: 'instant',
        available: true,
    },
    {
        id: 'ccd',
        icon: Building2,
        labelKey: 'payment.methods.ccd.label',
        descKey: 'payment.methods.ccd.desc',
        processingTime: 'instant',
        available: true,
    },
    {
        id: 'cheque',
        icon: FileText,
        labelKey: 'payment.methods.cheque.label',
        descKey: 'payment.methods.cheque.desc',
        processingTime: '3-5 days',
        available: true,
    },
    {
        id: 'neft',
        icon: Landmark,
        labelKey: 'payment.methods.neft.label',
        descKey: 'payment.methods.neft.desc',
        processingTime: '1-2 days',
        available: true,
    },
    {
        id: 'cash',
        icon: Banknote,
        labelKey: 'payment.methods.cash.label',
        descKey: 'payment.methods.cash.desc',
        processingTime: 'instant',
        available: true,
    },
]

// Cash limit (regulatory compliance)
export const CASH_LIMIT = 50000

// Sample deposit accounts (will be replaced with API data later)
// ACD accounts - Agent deposit accounts
export const SAMPLE_ACD_ACCOUNTS: DepositAccount[] = [
    {
        id: 'acd1',
        accountNumber: 'ACD-10001',
        name: 'Rajesh Kumar',
        balance: 1000000,
    },
    {
        id: 'acd2',
        accountNumber: 'ACD-10002',
        name: 'Priya Sharma',
        balance: 50000,
    },
    {
        id: 'acd3',
        accountNumber: 'ACD-10003',
        name: 'Amit Verma',
        balance: 125000,
    },
]

// CCD accounts - Customer deposit accounts
export const SAMPLE_CCD_ACCOUNTS: DepositAccount[] = [
    { id: 'ccd1', accountNumber: 'CCD-20001', name: '', balance: 150000 },
    { id: 'ccd2', accountNumber: 'CCD-20002', name: '', balance: 200000 },
    { id: 'ccd3', accountNumber: 'CCD-20003', name: '', balance: 100000 },
]

// Map payment method to backend instrument code (must match master list)
export const PAYMENT_MODE_MAP: Record<PaymentMethodType, string> = {
    gateway: 'PYGT',
    acd: 'CHDP',
    ccd: 'CHDP',
    cheque: 'CHEQ',
    neft: 'NEFT',
    cash: 'CASH',
}

// Default available methods per purpose
export const DEFAULT_METHODS_BY_PURPOSE: Record<string, PaymentMethodType[]> = {
    NBWS: ['gateway', 'acd', 'ccd', 'cheque', 'neft', 'cash'],
    ADD_FUNDS: ['neft', 'cheque', 'cash'], // No gateway/acd/ccd for adding funds to accounts
    RECEIPT: ['neft', 'cheque', 'cash', 'gateway'],
    ENDORSEMENT: ['gateway', 'acd', 'ccd', 'cheque', 'neft', 'cash'],
}
