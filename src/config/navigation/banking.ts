/**
 * Banking Module Navigation Configuration
 *
 * Navigation structure for the Banking module (Financial operations).
 * Includes: Dashboard, Receipts, Cash Deposits, Bank Guarantees, Credit Lines, Payouts, Operations, Claims, Accounting
 *
 * NOTE: Access is controlled by backend template (licencemoduleuimap).
 * Translation keys follow module-prefixed pattern: banking.nav.*
 */
import {
    LayoutDashboard,
    Receipt,
    Wallet,
    Landmark,
    CreditCard,
    Coins,
    Banknote,
    RefreshCcw,
    Stamp,
    BookOpen,
    Settings2,
    Building2,
    ClipboardList,
    Shield,
    Plus,
    Search,
    BarChart3,
} from 'lucide-react'
import type { ModuleNavGroup } from '@/types/module.types'

export const bankingNavGroups: ModuleNavGroup[] = [
    {
        id: 'overview',
        titleKey: 'banking.nav.groups.overview',
        icon: LayoutDashboard,
        defaultExpanded: true,
        items: [
            {
                id: 'bankingDashboard',
                path: '/banking/dashboard',
                translationKey: 'banking.nav.dashboard',
                icon: LayoutDashboard,
            },
        ],
    },
    {
        id: 'collections',
        titleKey: 'banking.nav.groups.collections',
        icon: Receipt,
        defaultExpanded: true,
        items: [
            {
                id: 'receipts',
                path: '/banking/receipts',
                translationKey: 'banking.nav.receipts',
                icon: Receipt,
                featureFlag: 'receipts',
                allowDetailAccess: true,
            },
            {
                id: 'cashDeposits',
                path: '/banking/cash-deposits',
                translationKey: 'banking.nav.cashDeposits',
                icon: Wallet,
                featureFlag: 'cashDeposits',
            },
            {
                id: 'bankGuarantees',
                path: '/banking/bank-guarantees',
                translationKey: 'banking.nav.bankGuarantees',
                icon: Landmark,
                featureFlag: 'bankGuarantees',
            },
            {
                id: 'creditLines',
                path: '/banking/credit-lines',
                translationKey: 'banking.nav.creditLines',
                icon: CreditCard,
                featureFlag: 'creditLines',
            },
        ],
    },
    {
        id: 'masters',
        titleKey: 'banking.nav.groups.masters',
        icon: Landmark,
        items: [
            {
                id: 'bankMaster',
                path: '/banking/bank-master',
                translationKey: 'banking.nav.bankMaster',
                icon: Landmark,
                featureFlag: 'bankMaster',
            },
            {
                id: 'houseBankMaster',
                path: '/banking/house-bank-master',
                translationKey: 'banking.nav.houseBankMaster',
                icon: Building2,
            },
        ],
    },
    {
        id: 'disbursements',
        titleKey: 'banking.nav.groups.disbursements',
        icon: Coins,
        items: [
            {
                id: 'payouts',
                path: '/banking/payouts',
                translationKey: 'banking.nav.payouts',
                icon: Coins,
                allowDetailAccess: true,
            },
            {
                id: 'payoutWorkspace',
                path: '/banking/payout-workspace',
                translationKey: 'banking.nav.payoutWorkspace',
                icon: ClipboardList,
            },
            {
                id: 'paymentBatch',
                path: '/banking/payment-batch',
                translationKey: 'banking.nav.paymentBatches',
                icon: Banknote,
                featureFlag: 'paymentBatches',
            },
            {
                id: 'refund',
                path: '/banking/refunds/new',
                translationKey: 'banking.nav.refund',
                icon: RefreshCcw,
                featureFlag: 'refunds',
            },
            {
                id: 'stampDuty',
                path: '/banking/stamp-duty',
                translationKey: 'banking.nav.stampDuty',
                icon: Stamp,
                featureFlag: 'stampDuty',
            },
        ],
    },
    {
        id: 'operations',
        titleKey: 'banking.nav.groups.operations',
        icon: ClipboardList,
        items: [
            {
                id: 'serviceRequests',
                path: '/banking/service-request-list',
                translationKey: 'banking.nav.serviceRequestList',
                icon: Search,
            },
            {
                id: 'serviceRequestWorkspace',
                path: '/banking/service-requests',
                translationKey: 'banking.nav.serviceRequestWorkspace',
                icon: ClipboardList,
            },
        ],
    },
    {
        id: 'claims',
        titleKey: 'banking.nav.groups.claims',
        icon: Shield,
        items: [
            {
                id: 'claimsWorkspace',
                path: '/banking/claims-workspace',
                translationKey: 'banking.nav.claimsWorkspace',
                icon: ClipboardList,
            },
            {
                id: 'intimateClaim',
                path: '/banking/claims/intimate',
                translationKey: 'banking.nav.intimateClaim',
                icon: Plus,
            },
            {
                id: 'claimsEnquiry',
                path: '/banking/claims/enquiry',
                translationKey: 'banking.nav.claimsEnquiry',
                icon: Search,
            },
            {
                id: 'claimReports',
                path: '/banking/claims/reports',
                translationKey: 'banking.nav.claimReports',
                icon: BarChart3,
            },
        ],
    },
    {
        id: 'accounting',
        titleKey: 'banking.nav.groups.accounting',
        icon: Building2,
        items: [
            {
                id: 'generalLedger',
                path: '/banking/ledger',
                translationKey: 'banking.nav.generalLedger',
                icon: BookOpen,
                featureFlag: 'generalLedger',
            },
            {
                id: 'accountingEntries',
                path: '/banking/accounting',
                translationKey: 'banking.nav.accountingEntries',
                icon: BookOpen,
            },
        ],
    },
]
