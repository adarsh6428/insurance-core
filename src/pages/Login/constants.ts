import type { UserRole } from '@/types'
import { getClientConfig } from '@/config/client'
import {
    Briefcase,
    Calculator,
    ClipboardCheck,
    FileCheck,
    Gavel,
    Server,
    Settings,
    User,
    UserCheck,
    UserCog,
} from 'lucide-react'
import type { DemoUser } from './types'

export const getDemoUsers = (
    t: (key: string) => string
): Record<UserRole, DemoUser> => {
    const domain = getClientConfig().emailDomain
    return {
        CUST: {
            name: 'Neha Gupta',
            email: `neha.gupta@customer.com`,
            role: 'CUST',
            displayName: t('roles.customer') || 'Customer',
            description:
                t('roles.customerDesc') ||
                'View policies, submit documents & track claims',
            icon: User,
        },
        SALES: {
            name: 'Arjun Mehta',
            email: `arjun.mehta@${domain}`,
            role: 'SALES',
            displayName: t('roles.sales'),
            description: t('roles.salesDesc'),
            icon: UserCheck,
        },
        BRKR: {
            name: 'Kavita Nair',
            email: `kavita.nair@broker.com`,
            role: 'BRKR',
            displayName: t('roles.broker'),
            description: t('roles.brokerDesc'),
            icon: Briefcase,
        },
        UW: {
            name: 'Ravi Krishnan',
            email: `ravi.krishnan@${domain}`,
            role: 'UW',
            displayName: t('roles.underwriter'),
            description: t('roles.underwriterDesc'),
            icon: FileCheck,
        },
        HOUW: {
            name: 'Sunita Rao',
            email: `sunita.rao@${domain}`,
            role: 'HOUW',
            displayName: t('roles.headUnderwriter'),
            description: t('roles.headUnderwriterDesc'),
            icon: ClipboardCheck,
        },
        OPS: {
            name: 'Deepak Joshi',
            email: `deepak.joshi@${domain}`,
            role: 'OPS',
            displayName: t('roles.operations'),
            description: t('roles.operationsDesc'),
            icon: Settings,
        },
        FIN: {
            name: 'Meera Iyer',
            email: `meera.iyer@${domain}`,
            role: 'FIN',
            displayName: t('roles.finance'),
            description: t('roles.financeDesc'),
            icon: Calculator,
        },
        CLMH: {
            name: 'Priya Sharma',
            email: `priya.sharma@${domain}`,
            role: 'CLMH',
            displayName: t('roles.claimHandler'),
            description: t('roles.claimHandlerDesc'),
            icon: Gavel,
        },
        RI: {
            name: 'Anil Kapoor',
            email: `anil.kapoor@${domain}`,
            role: 'RI',
            displayName: t('roles.reinsurance') || 'Reinsurance',
            description:
                t('roles.reinsuranceDesc') ||
                'Manage treaties, programs & RI accounting',
            icon: Briefcase,
        },
        CONFIG: {
            name: 'Config Admin',
            email: `config.admin@${domain}`,
            role: 'CONFIG',
            displayName: t('roles.configurator') || 'Configurator',
            description:
                t('roles.configuratorDesc') ||
                'Configure products, keywords, formulas',
            icon: Server,
        },
        ADMIN: {
            name: 'System Admin',
            email: `admin@${domain}`,
            role: 'ADMIN',
            displayName: t('roles.admin'),
            description: t('roles.adminDesc'),
            icon: UserCog,
        },
        SUPERADMIN: {
            name: 'Super Admin',
            email: `superadmin@${domain}`,
            role: 'SUPERADMIN',
            displayName: t('roles.superadmin') || 'Super Admin',
            description:
                t('roles.superadminDesc') ||
                'Full system access and administration',
            icon: UserCog,
        },
    }
}

export const ROLE_IDS: Record<UserRole, string> = {
    CUST: 'CUST001',
    SALES: 'SALES001',
    BRKR: 'BRKR001',
    UW: 'UW001',
    HOUW: 'HOUW001',
    OPS: 'OPS001',
    FIN: 'FIN001',
    CLMH: 'CLMH001',
    RI: 'RI001',
    CONFIG: 'CONFIG001',
    ADMIN: 'ADMIN001',
    SUPERADMIN: 'SUPERADMIN001',
}
