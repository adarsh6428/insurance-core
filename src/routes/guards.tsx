import React from 'react'
import { Navigate } from 'react-router-dom'

import { MODULES } from '@/config/modules'
import { useAuthStore, useHasHydrated, useModuleStore } from '@/store'

// ==============================================
// Loading Spinner Component
// ==============================================
export const PageLoader: React.FC = () => (
    <div className="min-h-[60vh] flex items-center justify-center bg-gray-50 dark:bg-slate-900">
        <div className="text-center space-y-4">
            {/* Animated spinner */}
            <div className="relative w-16 h-16 mx-auto">
                <div className="absolute inset-0 rounded-full border-4 border-slate-200 dark:border-slate-700"></div>
                <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-primary-500 animate-spin"></div>
            </div>
            {/* Loading text */}
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400 animate-pulse">
                Loading...
            </p>
        </div>
    </div>
)

// ==============================================
// Hydration Gate - Prevents rendering until store is hydrated
// ==============================================
export const HydrationGate: React.FC<{ children: React.ReactNode }> = ({
    children,
}) => {
    const hasHydrated = useHasHydrated()

    if (!hasHydrated) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-900">
                <PageLoader />
            </div>
        )
    }

    return <>{children}</>
}

// ==============================================
// Route Guards
// ==============================================

export const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({
    children,
}) => {
    const { isAuthenticated } = useAuthStore()

    if (!isAuthenticated) {
        return <Navigate to="/login" replace />
    }

    return <>{children}</>
}

export const PublicRoute: React.FC<{ children: React.ReactNode }> = ({
    children,
}) => {
    const { isAuthenticated } = useAuthStore()
    const { selectedModule } = useModuleStore()

    if (isAuthenticated) {
        // If already authenticated, redirect to selected module or portal
        if (selectedModule) {
            const moduleRoutes: Record<string, string> = {
                product: '/product/dashboard',
                banking: '/banking/dashboard',
                reinsurance: '/reinsurance/dashboard',
                config: '/config',
            }
            return <Navigate to={moduleRoutes[selectedModule]} replace />
        }
        return <Navigate to="/modules" replace />
    }

    return <>{children}</>
}

// ==============================================
// Smart Home Redirect Component
// ==============================================
/**
 * SmartHomeRedirect - Redirects to appropriate location based on module selection
 *
 * If a module is selected, redirects to that module's dashboard.
 * Otherwise, redirects to the module selection page.
 */
export function SmartHomeRedirect() {
    const { selectedModule } = useModuleStore()

    if (selectedModule && MODULES[selectedModule]) {
        return <Navigate to={MODULES[selectedModule].defaultRoute} replace />
    }

    return <Navigate to="/modules" replace />
}
