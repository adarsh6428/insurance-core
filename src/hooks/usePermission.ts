/**
 * usePermission - Type-safe permission checking hook
 *
 * Provides imperative access control checks using the centralized permission system.
 * Uses templateAccessStore under the hood.
 *
 * @example
 * // Single permission check
 * const canViewLimits = usePermission(PERMISSIONS.BANKING.RECEIPTS.LIMITS);
 *
 * @example
 * // Multiple permissions with AND logic (must have all)
 * const canEditLimits = usePermission([
 *   PERMISSIONS.BANKING.RECEIPTS.LIMITS,
 *   PERMISSIONS.BANKING.RECEIPTS.EDIT
 * ]);
 *
 * @example
 * // Multiple permissions with OR logic (must have at least one)
 * const isManager = usePermission([
 *   PERMISSIONS.CONFIG.ROLE_MANAGEMENT,
 *   PERMISSIONS.BANKING.SETTINGS
 * ], 'any');
 */
import { useMemo } from 'react'
import { useHasTemplateAccess } from '@/store/templateAccessStore'
import { useIsCrossModuleDetail } from '@/context/CrossModuleDetailContext'
import type { PermissionId } from '@/constants/permissions'

/**
 * Hook to check if user has permission(s)
 *
 * @param permissionId - Single permission ID or array of permission IDs
 * @param mode - 'all' (AND logic, default) or 'any' (OR logic)
 * @returns boolean indicating if user has the required permission(s)
 */
export function usePermission(
    permissionId: PermissionId | PermissionId[] | undefined,
    mode: 'all' | 'any' = 'all'
): boolean {
    const hasAccess = useHasTemplateAccess()
    const isCrossModuleDetail = useIsCrossModuleDetail()

    return useMemo(() => {
        // No permission required = always allowed
        if (!permissionId) return true

        // Cross-module detail access: user navigated to a detail page in another
        // module via allowDetailAccess (e.g., receipt detail from policy page).
        // Grant full read access to all sub-permissions on the page.
        if (isCrossModuleDetail) return true

        const ids = Array.isArray(permissionId) ? permissionId : [permissionId]

        // Empty array = always allowed
        if (ids.length === 0) return true

        return mode === 'all'
            ? ids.every((id) => hasAccess(id))
            : ids.some((id) => hasAccess(id))
    }, [permissionId, mode, hasAccess, isCrossModuleDetail])
}

/**
 * Hook to get multiple permission states at once
 *
 * @example
 * const { canView, canEdit, canDelete } = usePermissions({
 *   canView: PERMISSIONS.BANKING.RECEIPTS.DETAILS,
 *   canEdit: PERMISSIONS.BANKING.RECEIPTS.EDIT,
 *   canDelete: PERMISSIONS.BANKING.RECEIPTS.DELETE,
 * });
 */
export function usePermissions<
    T extends Record<string, PermissionId | PermissionId[]>,
>(permissionMap: T): Record<keyof T, boolean> {
    const hasAccess = useHasTemplateAccess()

    return useMemo(() => {
        const result = {} as Record<keyof T, boolean>

        for (const [key, permissionId] of Object.entries(permissionMap)) {
            const ids = Array.isArray(permissionId)
                ? permissionId
                : [permissionId]
            result[key as keyof T] = ids.every((id) => hasAccess(id))
        }

        return result
    }, [permissionMap, hasAccess])
}

export default usePermission
