/**
 * Product Module Navigation Configuration
 *
 * Navigation structure for the Product module (Insurance operations).
 * Includes: Dashboard, Products, Applications, Policies
 *
 * NOTE: Access is controlled by backend template (licencemoduleuimap).
 * Translation keys follow module-prefixed pattern: product.nav.*
 */
import {
    LayoutDashboard,
    FileText,
    Users,
    Package,
    ClipboardList,
    MessageSquare,
    Shield,
    Briefcase,
    FileEdit,
    Heart,
    Building2,
    BarChart3,
    UserCircle,
    TrendingUp,
    DollarSign,
    RefreshCcw,
    Plus,
    Skull,
    Award,
    Car,
    HeartPulse,
} from 'lucide-react'
import type { ModuleNavGroup } from '@/types/module.types'

export const productNavGroups: ModuleNavGroup[] = [
    {
        id: 'main',
        titleKey: 'product.nav.groups.main',
        icon: LayoutDashboard,
        defaultExpanded: true,
        items: [
            {
                id: 'productDashboard',
                path: '/product/dashboard',
                translationKey: 'product.nav.dashboard',
                icon: LayoutDashboard,
            },
            {
                id: 'applications',
                path: '/product/applications',
                translationKey: 'product.nav.applications',
                icon: FileText,
            },
            {
                id: 'policies',
                path: '/product/policies',
                translationKey: 'product.nav.policies',
                icon: Shield,
            },
            {
                id: 'products',
                path: '/product/products',
                translationKey: 'product.nav.products',
                icon: Package,
            },
            {
                id: 'customers',
                path: '/product/customers',
                translationKey: 'product.nav.customers',
                icon: Users,
            },
            {
                id: 'messages',
                path: '/product/messages',
                translationKey: 'product.nav.messages',
                icon: MessageSquare,
            },
        ],
    },
    {
        id: 'newBusiness',
        titleKey: 'product.nav.groups.newBusiness',
        icon: Briefcase,
        defaultExpanded: true,
        items: [
            {
                id: 'workspace',
                path: '/product/workspace',
                translationKey: 'product.nav.workspace',
                icon: ClipboardList,
            },
        ],
    },
    {
        id: 'operationsend',
        titleKey: 'product.nav.groups.operations',
        icon: ClipboardList,
        defaultExpanded: true,
        items: [
            {
                id: 'endorsement',
                path: '/product/operations/endorsements',
                translationKey: 'product.nav.endorsements',
                icon: FileText,
                allowDetailAccess: true,
            },
            {
                id: 'endorsement-add',
                path: '/product/operations/endorsements/initiate',
                translationKey: 'product.nav.endorsementAdd',
                icon: FileText,
                hidden: true,
            },
            {
                id: 'endorsementworkspace',
                path: '/product/operations/endorsement-workspace',
                translationKey: 'product.nav.endorsementWorkspace',
                icon: FileEdit,
            },
        ],
    },
    {
        id: 'ghi',
        titleKey: 'product.nav.groups.ghi',
        icon: Shield,
        defaultExpanded: false,
        items: [
            {
                id: 'ghiWorkspace',
                path: '/product/ghi/workspace',
                translationKey: 'product.nav.ghiWorkspace',
                icon: ClipboardList,
            },
            {
                id: 'ghiClaims',
                path: '',
                translationKey: 'product.nav.groups.ghiClaims',
                icon: FileText,
                children: [
                    {
                        id: 'ghiClaimsWorkspace',
                        path: '/product/claims/workspace',
                        translationKey: 'product.nav.ghiClaimsWorkspace',
                        icon: ClipboardList,
                    },
                    {
                        id: 'ghiIntimate',
                        path: '/product/claims/new',
                        translationKey: 'product.nav.ghiIntimate',
                        icon: Plus,
                    },
                ],
            },
            {
                id: 'ghiEndorsements',
                path: '',
                translationKey: 'product.nav.groups.ghiEndorsements',
                icon: FileEdit,
                children: [
                    {
                        id: 'ghiEndorsementWorkspace',
                        path: '/product/ghi/endorsements',
                        translationKey: 'product.nav.ghiEndorsementWorkspace',
                        icon: ClipboardList,
                    },
                ],
            },
            {
                id: 'ghiRenewals',
                path: '',
                translationKey: 'product.nav.groups.ghiRenewals',
                icon: RefreshCcw,
                children: [
                    {
                        id: 'ghiRenewalDashboard',
                        path: '/product/ghi/renewals',
                        translationKey: 'product.nav.ghiRenewalDashboard',
                        icon: RefreshCcw,
                    },
                ],
            },
            {
                id: 'ghiEmployeePortal',
                path: '',
                translationKey: 'product.nav.groups.ghiEmployeePortal',
                icon: UserCircle,
                children: [
                    {
                        id: 'ghiEmpDashboard',
                        path: '/product/ghi/employee/dashboard',
                        translationKey: 'product.nav.ghiEmpDashboard',
                        icon: LayoutDashboard,
                    },
                    {
                        id: 'ghiHealthCard',
                        path: '/product/ghi/employee/health-card',
                        translationKey: 'product.nav.ghiHealthCard',
                        icon: Heart,
                    },
                    {
                        id: 'ghiCoverage',
                        path: '/product/ghi/employee/coverage',
                        translationKey: 'product.nav.ghiCoverage',
                        icon: Shield,
                    },
                    {
                        id: 'ghiHospitals',
                        path: '/product/ghi/employee/hospitals',
                        translationKey: 'product.nav.ghiHospitals',
                        icon: Building2,
                    },
                    {
                        id: 'ghiDocuments',
                        path: '/product/ghi/employee/documents',
                        translationKey: 'product.nav.ghiDocuments',
                        icon: FileText,
                    },
                    {
                        id: 'ghiEmpClaims',
                        path: '/product/ghi/employee/claims',
                        translationKey: 'product.nav.ghiEmpClaims',
                        icon: ClipboardList,
                    },
                    {
                        id: 'ghiDependents',
                        path: '/product/ghi/employee/dependents',
                        translationKey: 'product.nav.ghiDependents',
                        icon: Users,
                    },
                    {
                        id: 'ghiUtilization',
                        path: '/product/ghi/employee/utilization',
                        translationKey: 'product.nav.ghiUtilization',
                        icon: BarChart3,
                    },
                    {
                        id: 'ghiProfile',
                        path: '/product/ghi/employee/profile',
                        translationKey: 'product.nav.ghiProfile',
                        icon: UserCircle,
                    },
                ],
            },
            {
                id: 'ghiHRPortal',
                path: '',
                translationKey: 'product.nav.groups.ghiHRPortal',
                icon: Users,
                children: [
                    {
                        id: 'ghiHRDashboard',
                        path: '/product/ghi/hr/dashboard',
                        translationKey: 'product.nav.ghiHRDashboard',
                        icon: LayoutDashboard,
                    },
                    {
                        id: 'ghiHRMembers',
                        path: '/product/ghi/hr/members',
                        translationKey: 'product.nav.ghiHRMembers',
                        icon: Users,
                    },
                ],
            },
            {
                id: 'ghiBrokerPortal',
                path: '',
                translationKey: 'product.nav.groups.ghiBrokerPortal',
                icon: Briefcase,
                children: [
                    {
                        id: 'ghiBrokerDashboard',
                        path: '/product/ghi/broker/dashboard',
                        translationKey: 'product.nav.ghiBrokerDashboard',
                        icon: LayoutDashboard,
                    },
                    {
                        id: 'ghiBrokerPipeline',
                        path: '/product/ghi/broker/pipeline',
                        translationKey: 'product.nav.ghiBrokerPipeline',
                        icon: TrendingUp,
                    },
                    {
                        id: 'ghiBrokerCommissions',
                        path: '/product/ghi/broker/commissions',
                        translationKey: 'product.nav.ghiBrokerCommissions',
                        icon: DollarSign,
                    },
                ],
            },
        ],
    },
    {
        id: 'gtl',
        titleKey: 'product.nav.groups.gtl',
        icon: Heart,
        defaultExpanded: false,
        items: [
            {
                id: 'gtlWorkspace',
                path: '/product/gtl/workspace',
                translationKey: 'product.nav.gtlWorkspace',
                icon: ClipboardList,
            },
            {
                id: 'gtlClaims',
                path: '',
                translationKey: 'product.nav.groups.gtlClaims',
                icon: Skull,
                children: [
                    {
                        id: 'gtlClaimsWorkspace',
                        path: '/product/gtl/claims/workspace',
                        translationKey: 'product.nav.gtlClaimsWorkspace',
                        icon: ClipboardList,
                    },
                    {
                        id: 'gtlIntimate',
                        path: '/product/gtl/claims/new',
                        translationKey: 'product.nav.gtlIntimate',
                        icon: Plus,
                    },
                ],
            },
            {
                id: 'gtlEndorsements',
                path: '',
                translationKey: 'product.nav.groups.gtlEndorsements',
                icon: FileEdit,
                children: [
                    {
                        id: 'gtlEndorsementWorkspace',
                        path: '/product/gtl/endorsements',
                        translationKey: 'product.nav.gtlEndorsementWorkspace',
                        icon: ClipboardList,
                    },
                ],
            },
            {
                id: 'gtlRenewals',
                path: '',
                translationKey: 'product.nav.groups.gtlRenewals',
                icon: RefreshCcw,
                children: [
                    {
                        id: 'gtlRenewalDashboard',
                        path: '/product/gtl/renewals',
                        translationKey: 'product.nav.gtlRenewalDashboard',
                        icon: RefreshCcw,
                    },
                ],
            },
            {
                id: 'gtlEmployeePortal',
                path: '',
                translationKey: 'product.nav.groups.gtlEmployeePortal',
                icon: UserCircle,
                children: [
                    {
                        id: 'gtlEmpDashboard',
                        path: '/product/gtl/employee/dashboard',
                        translationKey: 'product.nav.gtlEmpDashboard',
                        icon: LayoutDashboard,
                    },
                    {
                        id: 'gtlCoverage',
                        path: '/product/gtl/employee/coverage',
                        translationKey: 'product.nav.gtlCoverage',
                        icon: Shield,
                    },
                    {
                        id: 'gtlNomination',
                        path: '/product/gtl/employee/nomination',
                        translationKey: 'product.nav.gtlNomination',
                        icon: Users,
                    },
                    {
                        id: 'gtlCOI',
                        path: '/product/gtl/employee/coi',
                        translationKey: 'product.nav.gtlCOI',
                        icon: Award,
                    },
                    {
                        id: 'gtlEmpClaims',
                        path: '/product/gtl/employee/claims',
                        translationKey: 'product.nav.gtlEmpClaims',
                        icon: ClipboardList,
                    },
                    {
                        id: 'gtlProfile',
                        path: '/product/gtl/employee/profile',
                        translationKey: 'product.nav.gtlProfile',
                        icon: UserCircle,
                    },
                ],
            },
            {
                id: 'gtlHRPortal',
                path: '',
                translationKey: 'product.nav.groups.gtlHRPortal',
                icon: Users,
                children: [
                    {
                        id: 'gtlHRDashboard',
                        path: '/product/gtl/hr/dashboard',
                        translationKey: 'product.nav.gtlHRDashboard',
                        icon: LayoutDashboard,
                    },
                    {
                        id: 'gtlHRMembers',
                        path: '/product/gtl/hr/members',
                        translationKey: 'product.nav.gtlHRMembers',
                        icon: Users,
                    },
                ],
            },
            {
                id: 'gtlBrokerPortal',
                path: '',
                translationKey: 'product.nav.groups.gtlBrokerPortal',
                icon: Briefcase,
                children: [
                    {
                        id: 'gtlBrokerDashboard',
                        path: '/product/gtl/broker/dashboard',
                        translationKey: 'product.nav.gtlBrokerDashboard',
                        icon: LayoutDashboard,
                    },
                    {
                        id: 'gtlBrokerPipeline',
                        path: '/product/gtl/broker/pipeline',
                        translationKey: 'product.nav.gtlBrokerPipeline',
                        icon: TrendingUp,
                    },
                    {
                        id: 'gtlBrokerCommissions',
                        path: '/product/gtl/broker/commissions',
                        translationKey: 'product.nav.gtlBrokerCommissions',
                        icon: DollarSign,
                    },
                ],
            },
        ],
    },
    {
        id: 'motor',
        titleKey: 'product.nav.groups.motor',
        icon: Car,
        defaultExpanded: false,
        items: [
            {
                id: 'motorWorkspace',
                path: '/product/motor/workspace',
                translationKey: 'product.nav.motorWorkspace',
                icon: ClipboardList,
            },
            {
                id: 'motorClaims',
                path: '',
                translationKey: 'product.nav.groups.motorClaims',
                icon: FileText,
                children: [
                    {
                        id: 'motorClaimsWorkspace',
                        path: '/product/motor/claims',
                        translationKey: 'product.nav.motorClaimsWorkspace',
                        icon: ClipboardList,
                    },
                    {
                        id: 'motorIntimate',
                        path: '/product/motor/claims/intimate',
                        translationKey: 'product.nav.motorIntimate',
                        icon: Plus,
                    },
                ],
            },
            {
                id: 'motorEndorsementWorkspace',
                path: '/product/motor/endorsements',
                translationKey: 'product.nav.motorEndorsementWorkspace',
                icon: FileEdit,
            },
            {
                id: 'motorCustomerPortal',
                path: '',
                translationKey: 'product.nav.groups.motorCustomerPortal',
                icon: UserCircle,
                children: [
                    {
                        id: 'motorCustomerDashboard',
                        path: '/product/motor/customer/dashboard',
                        translationKey: 'product.nav.motorCustomerDashboard',
                        icon: LayoutDashboard,
                    },
                    {
                        id: 'motorCustomerClaims',
                        path: '/product/motor/customer/claims',
                        translationKey: 'product.nav.motorCustomerClaims',
                        icon: ClipboardList,
                    },
                    {
                        id: 'motorCustomerDocuments',
                        path: '/product/motor/customer/documents',
                        translationKey: 'product.nav.motorCustomerDocuments',
                        icon: FileText,
                    },
                    {
                        id: 'motorCustomerEndorse',
                        path: '/product/motor/customer/endorse',
                        translationKey: 'product.nav.motorCustomerEndorse',
                        icon: FileEdit,
                    },
                ],
            },
        ],
    },
    {
        id: 'healthInsurance',
        titleKey: 'product.nav.groups.healthInsurance',
        icon: HeartPulse,
        defaultExpanded: false,
        items: [
            {
                id: 'healthInsWorkspace',
                path: '/product/health-ins/workspace',
                translationKey: 'product.nav.healthInsWorkspace',
                icon: ClipboardList,
            },
            {
                id: 'healthInsEndorsementWorkspace',
                path: '/product/health-ins/endorsements',
                translationKey: 'product.nav.healthInsEndorsementWorkspace',
                icon: FileEdit,
            },
        ],
    },
]
