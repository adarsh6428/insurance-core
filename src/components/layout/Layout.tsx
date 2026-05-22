import { clsx } from 'clsx'
import React, { useEffect, useRef } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'

import { Seo } from '@/components/seo'
import { Toast } from '@/components/ui/feedback'
import { NavigationBreadcrumbProvider } from '@/context/NavigationBreadcrumbContext'
import { useCurrentModule } from '@/hooks/useCurrentModule'
import { KnowledgeBotWidget } from '@/modules/knowledgebot/components'
import { useAuthStore } from '@/store/authStore'
import { useModuleHasHydrated, useModuleStore } from '@/store/moduleStore'
import { getBackgroundPatternClass, useThemeStore } from '@/store/themeStore'
import { useUIStore } from '@/store/uiStore'
import type { ModuleId } from '@/types/module.types'

import { CacheDisclaimer } from '../ui/CacheDisclaimer'
import { GlobalLoadingBar } from '../ui/GlobalLoadingBar'
import { Loader } from '../ui/Loader'
import { NavigationBreadcrumb } from '../ui/NavigationBreadcrumb'
import { ScrollNavigation } from '../ui/ScrollNavigation'
import { SkipLink } from '../ui/SkipLink'

import { Header } from './Header'
import { ModuleSidebar } from './ModuleSidebar'
import { TemplateRouteGuard } from './TemplateRouteGuard'

/** Derive a readable page title from the current URL pathname. */
function useSeoTitle(): string | undefined {
    const { pathname } = useLocation()
    // e.g. "/product/dashboard" → "Product Dashboard"
    const segments = pathname.split('/').filter(Boolean)
    if (segments.length === 0) return undefined
    return segments
        .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
        .join(' - ')
}

export const Layout: React.FC = () => {
    const { isAuthenticated } = useAuthStore()
    const { sidebarOpen } = useUIStore()
    const { selectedModule: storedModule, setSelectedModule } = useModuleStore()
    const { appearance } = useThemeStore()
    const moduleHydrated = useModuleHasHydrated()
    const { pathname } = useLocation()
    const isConfigRoute = pathname?.startsWith('/config')
    // Get current module from URL (source of truth)
    const currentModule = useCurrentModule()

    // SEO title from current route (must be called before any early returns)
    const seoTitle = useSeoTitle()

    // Track previous module to detect actual changes (not store updates)
    const prevModuleRef = useRef<ModuleId | null>(null)

    // Sync URL module to store for persistence (runs after render, not during)
    // Only syncs when URL module actually changes, not when store changes
    useEffect(() => {
        if (currentModule && currentModule !== prevModuleRef.current) {
            prevModuleRef.current = currentModule
            // Only update store if it differs (avoids unnecessary cache clear)
            if (currentModule !== storedModule) {
                setSelectedModule(currentModule)
            }
        }
    }, [currentModule, storedModule, setSelectedModule])

    if (!isAuthenticated) {
        return <Navigate to="/login" replace />
    }

    // Wait for module store to hydrate before checking module selection
    if (!moduleHydrated) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-slate-900">
                <div className="text-center space-y-4">
                    <Loader size="lg" />
                </div>
            </div>
        )
    }

    // If not on a module route and no stored module, redirect to portal
    if (!currentModule && !storedModule) {
        return <Navigate to="/modules" replace />
    }

    // Get background pattern class from user preference
    const backgroundPatternClass = getBackgroundPatternClass(
        appearance.backgroundPattern
    )

    return (
        <NavigationBreadcrumbProvider>
            <div
                className={clsx(
                    'min-h-screen flex flex-col bg-gray-50 dark:bg-slate-900',
                    backgroundPatternClass
                )}
            >
                <Seo title={seoTitle} />
                <SkipLink />
                <GlobalLoadingBar />
                <ModuleSidebar />
                <Header />
                <main
                    id="main-content"
                    className={clsx(
                        'flex-1 pt-16 transition-all duration-300',
                        sidebarOpen ? 'lg:ml-64' : 'lg:ml-14'
                    )}
                >
                    <div className="px-2 md:px-3 pt-1 pb-1 ">
                        <NavigationBreadcrumb
                            className="mb-1"
                            showHome={isConfigRoute ? true : false}
                        />
                        <TemplateRouteGuard>
                            <Outlet />
                        </TemplateRouteGuard>
                    </div>
                    {/* Footer with cache disclaimer - compact */}
                    <footer className="px-4 py-1 flex justify-center">
                        <CacheDisclaimer variant="inline" />
                    </footer>
                </main>
                <Toast />

                {/* Scroll Navigation - Global scroll controls */}
                <ScrollNavigation threshold={150} autoHideDelay={2500} />

                {/* Knowledge Bot Assistant - RAG-powered knowledge base chat */}
                <KnowledgeBotWidget
                    position="bottom-right"
                    persistConversation={true}
                    showSuggestions={true}
                    headerTitle="Knowledge Assistant"
                    welcomeMessage="Hello! I'm your Knowledge Assistant. I can help you with questions about insurance product configuration. How can I assist you today?"
                />
            </div>
        </NavigationBreadcrumbProvider>
    )
}
