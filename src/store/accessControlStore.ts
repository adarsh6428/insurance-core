/**
 * Access Control Store - Role-based permissions
 */
import type { UserRole } from '../types'
import { useAuthStore } from './authStore'

// Role-based permissions configuration
const rolePermissions: Record<
    UserRole,
    {
        canView: string[]
        canEdit: string[]
        canApprove: boolean
        canRefer: boolean
        canModifyTC: boolean
        canAddLoading: boolean
    }
> = {
    SALES: {
        canView: ['*'],
        canEdit: ['proposer', 'coverage', 'documents'],
        canApprove: false,
        canRefer: true,
        canModifyTC: false,
        canAddLoading: false,
    },
    BRKR: {
        canView: ['*'],
        canEdit: ['proposer', 'coverage', 'documents'],
        canApprove: false,
        canRefer: true,
        canModifyTC: false,
        canAddLoading: false,
    },
    UW: {
        canView: ['*'],
        canEdit: ['*'],
        canApprove: true,
        canRefer: true,
        canModifyTC: true,
        canAddLoading: true,
    },
    HOUW: {
        canView: ['*'],
        canEdit: ['*'],
        canApprove: true,
        canRefer: false,
        canModifyTC: true,
        canAddLoading: true,
    },
    OPS: {
        canView: ['*'],
        canEdit: ['documents', 'policy'],
        canApprove: false,
        canRefer: false,
        canModifyTC: false,
        canAddLoading: false,
    },
    FIN: {
        canView: ['*'],
        canEdit: ['payment'],
        canApprove: false,
        canRefer: false,
        canModifyTC: false,
        canAddLoading: false,
    },
    CLMH: {
        canView: ['*'],
        canEdit: ['claims'],
        canApprove: true,
        canRefer: true,
        canModifyTC: false,
        canAddLoading: false,
    },
    RI: {
        canView: ['*'],
        canEdit: ['reinsurance', 'treaties', 'programs'],
        canApprove: true,
        canRefer: true,
        canModifyTC: false,
        canAddLoading: false,
    },
    CONFIG: {
        canView: ['*'],
        canEdit: [
            'products',
            'keywords',
            'formulas',
            'rateTables',
            'validationRules',
        ],
        canApprove: false,
        canRefer: false,
        canModifyTC: false,
        canAddLoading: false,
    },
    ADMIN: {
        canView: ['*'],
        canEdit: ['*'],
        canApprove: true,
        canRefer: true,
        canModifyTC: true,
        canAddLoading: true,
    },
    SUPERADMIN: {
        canView: ['*'],
        canEdit: ['*'],
        canApprove: true,
        canRefer: true,
        canModifyTC: true,
        canAddLoading: true,
    },
    CUST: {
        canView: ['*'],
        canEdit: ['proposer', 'documents'],
        canApprove: false,
        canRefer: false,
        canModifyTC: false,
        canAddLoading: false,
    },
}

/**
 * Hook for checking user permissions
 */
export const useAccessControl = () => {
    const { user } = useAuthStore()

    const hasPermission = (action: string, resource: string): boolean => {
        if (!user) return false
        const perms = rolePermissions[user.role]
        if (action === 'view') {
            return (
                perms.canView.includes('*') || perms.canView.includes(resource)
            )
        }
        if (action === 'edit') {
            return (
                perms.canEdit.includes('*') || perms.canEdit.includes(resource)
            )
        }
        if (action === 'approve') return perms.canApprove
        if (action === 'refer') return perms.canRefer
        if (action === 'modifyTC') return perms.canModifyTC
        if (action === 'addLoading') return perms.canAddLoading
        return false
    }

    const canViewField = (_fieldName: string): boolean => {
        if (!user) return false
        return true // Implement field-level visibility
    }

    const canEditField = (_fieldName: string): boolean => {
        if (!user) return false
        const perms = rolePermissions[user.role]
        return perms.canEdit.includes('*')
    }

    return { hasPermission, canViewField, canEditField }
}
