/**
 * ProtectedRoute - Route-level access control component
 *
 * Protects entire routes based on template permissions.
 * Use in router configuration to guard access to pages.
 *
 * @example
 * // In router configuration
 * <Route
 *   path="/banking/receipts/:id"
 *   element={
 *     <ProtectedRoute permission={PERMISSIONS.BANKING.RECEIPTS.DETAILS}>
 *       <ReceiptDetail />
 *     </ProtectedRoute>
 *   }
 * />
 *
 * @example
 * // With custom redirect
 * <ProtectedRoute
 *   permission={PERMISSIONS.CONFIG.ROLE_MANAGEMENT}
 *   redirectTo="/dashboard"
 * >
 *   <AdminPage />
 * </ProtectedRoute>
 *
 * @example
 * // With custom fallback component
 * <ProtectedRoute
 *   permission={PERMISSIONS.BANKING.RECEIPTS.EDIT}
 *   fallback={<NoAccessPage message="You don't have permission to edit receipts" />}
 * >
 *   <EditReceiptPage />
 * </ProtectedRoute>
 */
import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { usePermission } from '@/hooks/usePermission';
import { useTemplateAccessStore } from '@/store/templateAccessStore';
import type { PermissionId } from '@/constants/permissions';

export interface ProtectedRouteProps {
  /**
   * Permission ID(s) required to access this route
   * Use PERMISSIONS constants for type safety
   */
  permission: PermissionId | PermissionId[];
  /**
   * How to evaluate multiple permissions
   * 'all' = AND logic - must have all (default)
   * 'any' = OR logic - must have at least one
   */
  permissionMode?: 'all' | 'any';
  /** Content to render if user has access */
  children: React.ReactNode;
  /**
   * Path to redirect to if user doesn't have access
   * Defaults to '/unauthorized'
   */
  redirectTo?: string;
  /**
   * Custom fallback component instead of redirect
   * If provided, takes precedence over redirectTo
   */
  fallback?: React.ReactNode;
  /**
   * Whether to preserve the attempted URL for redirect after login
   * Defaults to true
   */
  preserveAttemptedUrl?: boolean;
}

/**
 * Default unauthorized page component
 * Can be used as a fallback prop for ProtectedRoute
 */
export const DefaultUnauthorized: React.FC = () => (
  <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-900">
    <div className="text-center p-8">
      <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
        <svg
          className="w-8 h-8 text-red-600 dark:text-red-400"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
          />
        </svg>
      </div>
      <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-200 mb-2">
        Access Denied
      </h1>
      <p className="text-slate-600 dark:text-slate-400 mb-6">
        You don't have permission to access this page.
      </p>
      <a
        href="/"
        className="inline-flex items-center px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
      >
        Go to Home
      </a>
    </div>
  </div>
);

/**
 * Loading state while checking permissions
 */
const LoadingState: React.FC = () => (
  <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-900">
    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
  </div>
);

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  permission,
  permissionMode = 'all',
  children,
  redirectTo = '/unauthorized',
  fallback,
  preserveAttemptedUrl = true,
}) => {
  const location = useLocation();
  const isLoaded = useTemplateAccessStore((s) => s.isLoaded);
  const hasPermission = usePermission(permission, permissionMode);

  // Show loading while template access is being fetched
  if (!isLoaded) {
    return <LoadingState />;
  }

  // User has permission - render children
  if (hasPermission) {
    return <>{children}</>;
  }

  // User doesn't have permission - show fallback or redirect
  if (fallback) {
    return <>{fallback}</>;
  }

  // Redirect with optional state to preserve attempted URL
  return (
    <Navigate
      to={redirectTo}
      state={preserveAttemptedUrl ? { from: location.pathname } : undefined}
      replace
    />
  );
};

export default ProtectedRoute;
