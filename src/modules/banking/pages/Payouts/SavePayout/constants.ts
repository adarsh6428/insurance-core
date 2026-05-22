import {
    XCircle,
    TrendingDown,
    Shield,
    Users,
    Building2,
    Wallet,
    Banknote,
    User,
    Briefcase,
    Landmark,
    FileText,
    FileCheck,
    CreditCard,
    ArrowDownToLine,
    Send,
    Receipt,
    Undo2,
    Zap,
    Globe,
} from 'lucide-react'
import type {
    PayoutSourceConfig,
    PayeeTypeConfig,
    PaymentMethodConfig,
    SuspenseAccountType,
    AccountType,
} from './types'

// Re-export currency options from central location
export { CURRENCY_OPTIONS } from '@/constants/currency'

export const PAYOUT_SOURCES: PayoutSourceConfig[] = [
    {
        value: 'SUSP',
        label: 'Suspense',
        icon: Wallet,
        description: 'Suspense refund',
        color: 'text-amber-600 dark:text-amber-400',
    },
    {
        value: 'CANC',
        label: 'Cancellation',
        icon: XCircle,
        description: 'Policy cancellation',
        color: 'text-rose-600 dark:text-rose-400',
    },
    {
        value: 'NGEN',
        label: 'Neg. Endorsement',
        icon: TrendingDown,
        description: 'Negative endorsement',
        color: 'text-orange-600 dark:text-orange-400',
    },
    {
        value: 'CLAI',
        label: 'Claim',
        icon: Shield,
        description: 'Claim payout',
        color: 'text-emerald-600 dark:text-emerald-400',
    },
    {
        value: 'COMM',
        label: 'Commission',
        icon: Users,
        description: 'Agent commission',
        color: 'text-purple-600 dark:text-purple-400',
    },
    {
        value: 'REIN',
        label: 'Reinsurance',
        icon: Building2,
        description: 'Reinsurance payout',
        color: 'text-cyan-600 dark:text-cyan-400',
    },
    {
        value: 'ACLO',
        label: 'Account Closure',
        icon: Banknote,
        description: 'CD account closure',
        color: 'text-slate-600 dark:text-slate-400',
    },
]

export const PAYEE_TYPES: PayeeTypeConfig[] = [
    { value: 'INSD', label: 'Insured/Claimant', icon: Shield },
    { value: 'WKSP', label: 'Workshop/Garage', icon: Building2 },
    { value: 'SRVY', label: 'Surveyor', icon: User },
    { value: 'LEGL', label: 'Legal', icon: Landmark },
    { value: 'PROF', label: 'Professional', icon: Briefcase },
    { value: 'INVS', label: 'Investigator', icon: User },
    { value: 'OTHR', label: 'Other', icon: Users },
    { value: 'REIN', label: 'Reinsurer', icon: Building2 },
    { value: 'VEND', label: 'Vendor', icon: Landmark },
    { value: 'BENE', label: 'Beneficiary', icon: User },
    { value: 'APPO', label: 'Appointee', icon: User },
    { value: 'NOMI', label: 'Nominee', icon: User },
    { value: 'AGNT', label: 'Agent', icon: Briefcase },
    { value: 'CUST', label: 'Customer', icon: User },
]

// PAYEE_TYPE_COLORS moved to @/modules/banking/constants/entityColors.ts
// Import from there: import { PAYEE_TYPE_COLORS } from '@/modules/banking/constants/entityColors';

export const PAYMENT_METHODS: PaymentMethodConfig[] = [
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
    {
        value: 'CHDP',
        label: 'Cash Deposit',
        icon: Banknote,
        description: 'Cash Deposit to Account',
    },
    {
        value: 'RECEIPT',
        label: 'Receipt',
        icon: Receipt,
        description: 'Receipt Payment',
    },
    {
        value: 'BTS',
        label: 'Back to Source',
        icon: Undo2,
        description: 'Return to Source',
    },
    {
        value: 'IMPS',
        label: 'IMPS',
        icon: Zap,
        description: 'Immediate Payment Service',
    },
    {
        value: 'DIRD',
        label: 'Direct Debit',
        icon: ArrowDownToLine,
        description: 'Direct Debit',
    },
    {
        value: 'SWFT',
        label: 'SWIFT',
        icon: Globe,
        description: 'SWIFT Transfer',
    },
]

// PAYMENT_METHOD_COLORS moved to @/modules/banking/constants/entityColors.ts
// Import from there: import { PAYMENT_METHOD_COLORS } from '@/modules/banking/constants/entityColors';

export const SUSPENSE_TYPES: { value: SuspenseAccountType; label: string }[] = [
    { value: 'RECEIPT', label: 'Receipt' },
    { value: 'POLICY', label: 'Policy' },
    { value: 'PROPOSAL', label: 'Proposal' },
]

export const ACCOUNT_TYPES: { value: AccountType; label: string }[] = [
    { value: 'CCD', label: 'Customer CD' },
    { value: 'FCD', label: 'Financier CD' },
    { value: 'ACD', label: 'Agent CD' },
]

// Input styling constants
export const inputClass =
    'w-full px-3 py-2.5 text-sm border border-slate-200 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-hidden focus:ring-2 focus:ring-primary-500-20 focus:border-primary-500 dark:focus:border-primary-400 transition-all duration-200'
export const inputErrorClass =
    'border-rose-300 dark:border-rose-600 focus:ring-rose-500/20 focus:border-rose-500'
