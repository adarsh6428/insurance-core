/**
 * Reinsurance Module Navigation Configuration
 *
 * Navigation structure for the Reinsurance module.
 * Includes: Dashboard, Masters, Arrangements, Underwriting, Claims, Accounting, Reports
 *
 * NOTE: Access is controlled by backend template (licencemoduleuimap).
 */
import {
    AlertOctagon,
    AlertTriangle,
    ArrowLeftRight,
    BarChart3,
    BookOpen,
    Briefcase,
    Building,
    Calculator,
    Calendar,
    ClipboardList,
    Coins,
    Database,
    DollarSign,
    Edit,
    FileBarChart,
    FileCheck,
    FileSpreadsheet,
    FileText,
    GitBranch,
    Globe,
    HelpCircle,
    Layers,
    LayoutDashboard,
    Package,
    LineChart,
    Menu,
    Percent,
    Phone,
    PieChart,
    Receipt,
    Scale,
    Search,
    Settings,
    Shield,
    Star,
    Target,
    TrendingUp,
    UserCog,
    Users,
    Wallet,
    RefreshCcw,
} from 'lucide-react'

import type { ModuleNavGroup } from '@/types/module.types'

export const reinsuranceNavGroups: ModuleNavGroup[] = [
    // Overview
    {
        id: 'overview',
        titleKey: 'reinsurance.nav.groups.overview',
        icon: LayoutDashboard,
        defaultExpanded: true,
        items: [
            {
                id: 'reinsuranceDashboard',
                path: '/reinsurance/dashboard',
                translationKey: 'reinsurance.nav.dashboard',
                icon: LayoutDashboard,
            },
        ],
    },

    // Masters - Business Environment
    {
        id: 'masters-business',
        titleKey: 'reinsurance.nav.groups.mastersBusiness',
        icon: Globe,
        items: [
            {
                id: 'countries',
                path: '/reinsurance/masters/countries',
                translationKey: 'reinsurance.nav.countries',
                icon: Globe,
            },
            {
                id: 'currencies',
                path: '/reinsurance/masters/currencies',
                translationKey: 'reinsurance.nav.currencies',
                icon: Coins,
            },
            {
                id: 'reinsurers',
                path: '/reinsurance/masters/reinsurers',
                translationKey: 'reinsurance.nav.reinsurers',
                icon: Building,
            },
            {
                id: 'ratingAgencies',
                path: '/reinsurance/masters/rating-agencies',
                translationKey: 'reinsurance.nav.ratingAgencies',
                icon: Star,
            },
            {
                id: 'reinsurerRatings',
                path: '/reinsurance/masters/reinsurer-ratings',
                translationKey: 'reinsurance.nav.reinsurerRatings',
                icon: Target,
            },
            {
                id: 'frn',
                path: '/reinsurance/masters/frn',
                translationKey: 'reinsurance.nav.frn',
                icon: FileText,
            },
            {
                id: 'brokers',
                path: '/reinsurance/masters/brokers',
                translationKey: 'reinsurance.nav.brokers',
                icon: Briefcase,
            },
            {
                id: 'period',
                path: '/reinsurance/masters/periods',
                translationKey: 'reinsurance.nav.periodConfig',
                icon: Calendar,
            },
            {
                id: 'piGnpiMaster',
                path: '/reinsurance/masters/pi-gnpi',
                translationKey: 'reinsurance.nav.piGnpiMaster',
                icon: TrendingUp,
            },
        ],
    },

    // Reinsurance Arrangements
    {
        id: 'arrangements',
        titleKey: 'reinsurance.nav.groups.arrangements',
        icon: GitBranch,
        defaultExpanded: true,
        items: [
            {
                id: 'treatyCapture',
                path: '/reinsurance/treaties',
                translationKey: 'reinsurance.nav.treatyCapture',
                icon: FileText,
            },
            {
                id: 'programCapture',
                path: '/reinsurance/programs',
                translationKey: 'reinsurance.nav.programCapture',
                icon: FileCheck,
            },
            {
                id: 'programGroups',
                path: '/reinsurance/masters/ri-groups',
                translationKey: 'reinsurance.nav.riGroups',
                icon: GitBranch,
            },
            {
                id: 'facultativePlacements',
                path: '/reinsurance/facultative',
                translationKey: 'reinsurance.nav.facultativePlacements',
                icon: Users,
            },
        ],
    },

    // Masters - Product Configuration
    {
        id: 'masters-product',
        titleKey: 'reinsurance.nav.groups.mastersProduct',
        icon: Layers,
        items: [
            {
                id: 'products',
                path: '/reinsurance/masters/products',
                translationKey: 'reinsurance.nav.products',
                icon: Layers,
            },
            {
                id: 'riCoverageGroup',
                path: '/reinsurance/masters/ri-coverage-group',
                translationKey: 'reinsurance.nav.riCoverageGroup',
                icon: Shield,
            },
            {
                id: 'riProductConfig',
                path: '/reinsurance/masters/ri-product-config',
                translationKey: 'reinsurance.nav.riProductConfig',
                icon: Package,
            },
        ],
    },

    // Underwriting
    {
        id: 'underwriting',
        titleKey: 'reinsurance.nav.groups.underwriting',
        icon: Edit,
        items: [
            {
                id: 'proposalOverride',
                path: '/reinsurance/underwriting/proposal-override',
                translationKey: 'reinsurance.nav.proposalOverride',
                icon: Edit,
            },
            {
                id: 'accumulatedProposalOverride',
                path: '/reinsurance/underwriting/accumulated-proposal-override',
                translationKey: 'reinsurance.nav.accumulatedProposalOverride',
                icon: Layers,
            },
            {
                id: 'alterCession',
                path: '/reinsurance/underwriting/alter-cession',
                translationKey: 'reinsurance.nav.alterCession',
                icon: Scale,
            },
            {
                id: 'accumulatedAlterCession',
                path: '/reinsurance/underwriting/accumulated-alter-cession',
                translationKey: 'reinsurance.nav.accumulatedAlterCession',
                icon: Layers,
            },
        ],
    },

    // Claims
    {
        id: 'claims',
        titleKey: 'reinsurance.nav.groups.claims',
        icon: Shield,
        items: [
            {
                id: 'catastrophicClaims',
                path: '/reinsurance/claims/catastrophic',
                translationKey: 'reinsurance.nav.catastrophicClaims',
                icon: AlertOctagon,
            },
            {
                id: 'claimDetails',
                path: '/reinsurance/claims/details',
                translationKey: 'reinsurance.nav.claimDetails',
                icon: FileText,
            },
            {
                id: 'riskXlRecovery',
                path: '/reinsurance/claims/risk-xl-recovery',
                translationKey: 'reinsurance.nav.riskXlRecovery',
                icon: DollarSign,
            },
            {
                id: 'stopLossXl',
                path: '/reinsurance/claims/stop-loss-xl',
                translationKey: 'reinsurance.nav.stopLossXl',
                icon: AlertTriangle,
            },
            {
                id: 'pla',
                path: '/reinsurance/claims/pla',
                translationKey: 'reinsurance.nav.pla',
                icon: FileCheck,
            },
            {
                id: 'cla',
                path: '/reinsurance/claims/cla',
                translationKey: 'reinsurance.nav.cla',
                icon: Phone,
            },
        ],
    },

    // Accounting
    {
        id: 'accounting',
        titleKey: 'reinsurance.nav.groups.accounting',
        icon: Calculator,
        items: [
            {
                id: 'proportionalTreatyAccounting',
                path: '/reinsurance/accounting/proportional',
                translationKey: 'reinsurance.nav.proportionalTreatyAccounting',
                icon: Receipt,
            },
            {
                id: 'nonProportionalTreatyAccounting',
                path: '/reinsurance/accounting/non-proportional',
                translationKey:
                    'reinsurance.nav.nonProportionalTreatyAccounting',
                icon: Scale,
            },
            {
                id: 'settlement',
                path: '/reinsurance/accounting/settlement',
                translationKey: 'reinsurance.nav.settlement',
                icon: DollarSign,
            },
            {
                id: 'viewGl',
                path: '/reinsurance/accounting/gl',
                translationKey: 'reinsurance.nav.viewGl',
                icon: BookOpen,
            },
            {
                id: 'portfolioTransfer',
                path: '/reinsurance/accounting/portfolio-transfer',
                translationKey: 'reinsurance.nav.portfolioTransfer',
                icon: ArrowLeftRight,
            },
            {
                id: 'sectionWiseAccounting',
                path: '/reinsurance/accounting/section-wise',
                translationKey: 'reinsurance.nav.sectionWiseAccounting',
                icon: Layers,
            },
            {
                id: 'mdpBooking',
                path: '/reinsurance/accounting/mdp-booking',
                translationKey: 'reinsurance.nav.mdpBooking',
                icon: Wallet,
            },
            {
                id: 'receipts',
                path: '/reinsurance/accounting/receipts',
                translationKey: 'reinsurance.nav.receipts',
                icon: Receipt,
            },
            {
                id: 'treatyProfitCommission',
                path: '/reinsurance/accounting/profit-commission',
                translationKey: 'reinsurance.nav.treatyProfitCommission',
                icon: Percent,
            },
            {
                id: 'slidingScaleCommission',
                path: '/reinsurance/accounting/sliding-scale',
                translationKey: 'reinsurance.nav.slidingScaleCommission',
                icon: TrendingUp,
            },
            {
                id: 'cashCalls',
                path: '/reinsurance/accounting/cash-calls',
                translationKey: 'reinsurance.nav.cashCalls',
                icon: Phone,
            },
            {
                id: 'bordereauxGeneration',
                path: '/reinsurance/accounting/bordereaux',
                translationKey: 'reinsurance.nav.bordereauxGeneration',
                icon: FileSpreadsheet,
            },
        ],
    },

    // Performance Analysis
    {
        id: 'performance',
        titleKey: 'reinsurance.nav.groups.performance',
        icon: BarChart3,
        items: [
            {
                id: 'exposureAnalysis',
                path: '/reinsurance/performance/exposure',
                translationKey: 'reinsurance.nav.exposureAnalysis',
                icon: PieChart,
            },
            {
                id: 'treatyPerformance',
                path: '/reinsurance/performance/treaty',
                translationKey: 'reinsurance.nav.treatyPerformance',
                icon: LineChart,
            },
            {
                id: 'nonProportionalPerformance',
                path: '/reinsurance/performance/non-proportional',
                translationKey: 'reinsurance.nav.nonProportionalPerformance',
                icon: BarChart3,
            },
        ],
    },

    // MIS & Reports
    {
        id: 'reports',
        titleKey: 'reinsurance.nav.groups.reports',
        icon: FileBarChart,
        items: [
            {
                id: 'entityReports',
                path: '/reinsurance/reports/entity',
                translationKey: 'reinsurance.nav.entityReports',
                icon: FileText,
            },
            {
                id: 'allocationRecovery',
                path: '/reinsurance/reports/allocation-recovery',
                translationKey: 'reinsurance.nav.allocationRecovery',
                icon: ArrowLeftRight,
            },
            {
                id: 'accountingReports',
                path: '/reinsurance/reports/accounting',
                translationKey: 'reinsurance.nav.accountingReports',
                icon: Calculator,
            },
            {
                id: 'bordereauxReports',
                path: '/reinsurance/reports/bordereaux',
                translationKey: 'reinsurance.nav.bordereauxReports',
                icon: FileSpreadsheet,
            },
            {
                id: 'glReports',
                path: '/reinsurance/reports/gl',
                translationKey: 'reinsurance.nav.glReports',
                icon: BookOpen,
            },
            {
                id: 'irdaReports',
                path: '/reinsurance/reports/irda',
                translationKey: 'reinsurance.nav.irdaReports',
                icon: FileBarChart,
            },
        ],
    },

    // Settings & Admin
    {
        id: 'settings',
        titleKey: 'reinsurance.nav.groups.settings',
        icon: Settings,
        items: [
            {
                id: 'roleManagement',
                path: '/reinsurance/settings/roles',
                translationKey: 'reinsurance.nav.roleManagement',
                icon: UserCog,
            },
            {
                id: 'menuManagement',
                path: '/reinsurance/settings/menus',
                translationKey: 'reinsurance.nav.menuManagement',
                icon: Menu,
            },
        ],
    },

    // Enquiry
    {
        id: 'enquiry',
        titleKey: 'reinsurance.nav.groups.enquiry',
        icon: Search,
        items: [
            {
                id: 'policyEnquiry',
                path: '/reinsurance/enquiry/policy',
                translationKey: 'reinsurance.nav.policyEnquiry',
                icon: FileText,
            },
            {
                id: 'riClaimsEnquiry',
                path: '/reinsurance/enquiry/claims',
                translationKey: 'reinsurance.nav.claimsEnquiry',
                icon: AlertOctagon,
            },
        ],
    },

    // Help & Documentation
    {
        id: 'help',
        titleKey: 'reinsurance.nav.groups.help',
        icon: HelpCircle,
        items: [
            {
                id: 'applicationGuide',
                path: '/reinsurance/help/guide',
                translationKey: 'reinsurance.nav.applicationGuide',
                icon: BookOpen,
            },
            {
                id: 'functionalGuide',
                path: '/reinsurance/help/functional',
                translationKey: 'reinsurance.nav.functionalGuide',
                icon: ClipboardList,
            },
            {
                id: 'documentation',
                path: '/reinsurance/help/docs',
                translationKey: 'reinsurance.nav.documentation',
                icon: FileText,
            },
            {
                id: 'apiReference',
                path: '/reinsurance/help/api',
                translationKey: 'reinsurance.nav.apiReference',
                icon: Database,
            },
        ],
    },
]
