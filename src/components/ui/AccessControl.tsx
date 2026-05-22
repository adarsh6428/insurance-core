/**
 * AccessControl - Centralized access control wrapper component
 *
 * Wraps any component/element and controls visibility based on template access.
 * Uses licencemoduleuimap to check if the user has permission to see the content.
 *
 * @example
 * // Single permission (type-safe)
 * <AccessControl accessId={PERMISSIONS.BANKING.RECEIPTS.LIMITS}>
 *   <TabButton label="Limits" />
 * </AccessControl>
 *
 * @example
 * // Multiple permissions with AND logic (must have all)
 * <AccessControl accessId={[PERMISSIONS.BANKING.RECEIPTS.LIMITS, PERMISSIONS.BANKING.RECEIPTS.EDIT]}>
 *   <EditLimitButton />
 * </AccessControl>
 *
 * @example
 * // Multiple permissions with OR logic (must have at least one)
 * <AccessControl accessId={[PERMISSIONS.CONFIG.ROLE_MANAGEMENT, PERMISSIONS.BANKING.SETTINGS]} accessMode="any">
 *   <AdminPanel />
 * </AccessControl>
 *
 * @example
 * // With fallback content
 * <AccessControl accessId={PERMISSIONS.PRODUCT.PREMIUM_FEATURE} fallback={<UpgradePrompt />}>
 *   <PremiumContent />
 * </AccessControl>
 */
import React from 'react';
import { usePermission } from '@/hooks/usePermission';
import type { PermissionId } from '@/constants/permissions';

export interface AccessControlProps {
  /**
   * Permission ID(s) - maps to licencemoduleuimap.dataattribute
   * Use PERMISSIONS constants for type safety.
   * If not provided, children are always rendered.
   */
  accessId?: PermissionId | PermissionId[];
  /**
   * How to evaluate multiple accessIds
   * 'all' = AND logic - must have all (default, more secure)
   * 'any' = OR logic - must have at least one
   */
  accessMode?: 'all' | 'any';
  /** Content to render if user has access */
  children: React.ReactNode;
  /** Optional content to render if user doesn't have access */
  fallback?: React.ReactNode;
}

export const AccessControl: React.FC<AccessControlProps> = ({
  accessId,
  accessMode = 'all',
  children,
  fallback = null,
}) => {
  const hasPermission = usePermission(accessId, accessMode);

  return hasPermission ? <>{children}</> : <>{fallback}</>;
};

export default AccessControl;
