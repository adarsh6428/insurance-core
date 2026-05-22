/**
 * TemplateRouteGuard - Route-level template access enforcement
 *
 * Prevents direct URL access to routes the user's template doesn't permit.
 * Derives the dataattribute (group/item id) from the current URL using
 * the existing nav configs — no duplication of route→id mappings.
 *
 * Checks three levels:
 *   1. Module: hasAccess('banking')
 *   2. Group:  hasAccess('collections')
 *   3. Item:   hasAccess('receipts')
 *
 * If any level fails → redirect to /modules portal.
 * Unmatched routes (not in nav config) still check module-level access.
 * While template data is loading, all routes are allowed (graceful fallback).
 *
 * Loop Prevention:
 *   Tracks denied modules in sessionStorage to prevent infinite redirect loops
 *   when a module has no accessible sub-routes.
 */
import React, { useMemo, useEffect } from 'react'
import { useLocation, Navigate } from 'react-router-dom'
import {
    useAuthStore,
    useHasTemplateAccess,
    useTemplateAccessStore,
} from '@/store'
import { CrossModuleDetailContext } from '@/context/CrossModuleDetailContext'
import { moduleNavConfigs } from '@/config/navigation'
import { logger } from '@/utils/logger'
import type { ModuleId } from '@/types/module.types'

const DENIED_MODULES_KEY = 'template_denied_modules'

interface RouteAccessEntry {
    path: string
    itemId: string
    groupId: string
    moduleId: ModuleId
    allowDetailAccess?: boolean
}

/**
 * Static lookup: path → { itemId, groupId, moduleId } from all nav configs.
 * Built once at module load — nav configs are static.
 */
const routeAccessMapUnsorted: RouteAccessEntry[] = (() => {
    const entries: RouteAccessEntry[] = []
    for (const [moduleId, groups] of Object.entries(moduleNavConfigs)) {
        for (const group of groups) {
            for (const item of group.items) {
                // Skip parent container items with empty paths (e.g., ghiClaims, gtlEndorsements).
                // These are UI grouping containers for children — not real routes.
                // Empty paths cause pathname.startsWith('') to match EVERYTHING,
                // which incorrectly blocks unrelated routes when the user lacks access to that group.
                if (!item.path) continue
                entries.push({
                    path: item.path,
                    itemId: item.id,
                    groupId: group.id,
                    moduleId: moduleId as ModuleId,
                    allowDetailAccess: item.allowDetailAccess,
                })
            }
        }
    }
    return entries
})()

/**
 * Sorted by path length descending for most-specific-first route matching.
 */
const routeAccessMap: RouteAccessEntry[] = [...routeAccessMapUnsorted].sort(
    (a, b) => b.path.length - a.path.length
)

/** Extract module id from pathname: '/banking/receipts' → 'banking' */
const VALID_MODULES = new Set<string>([
    'product',
    'banking',
    'reinsurance',
    'config',
    'knowledgehub',
])

function getModuleFromPath(pathname: string): ModuleId | null {
    const segment = pathname.split('/')[1]
    return VALID_MODULES.has(segment) ? (segment as ModuleId) : null
}

/** Get denied modules from sessionStorage */
function getDeniedModules(): Set<string> {
    try {
        const stored = sessionStorage.getItem(DENIED_MODULES_KEY)
        return stored ? new Set(JSON.parse(stored)) : new Set()
    } catch {
        return new Set()
    }
}

/** Add a module to denied list */
function addDeniedModule(moduleId: string): void {
    try {
        const denied = getDeniedModules()
        denied.add(moduleId)
        sessionStorage.setItem(DENIED_MODULES_KEY, JSON.stringify([...denied]))
    } catch {
        // Ignore storage errors
    }
}

/** Clear denied modules (call on successful navigation or logout) */
export function clearDeniedModules(): void {
    try {
        sessionStorage.removeItem(DENIED_MODULES_KEY)
    } catch {
        // Ignore storage errors
    }
}

/** Check if a module has any accessible routes */
export function hasAccessibleRoutes(
    moduleId: ModuleId,
    hasAccess: (id: string) => boolean
): boolean {
    const moduleRoutes = routeAccessMap.filter(
        (entry) => entry.moduleId === moduleId
    )
    return moduleRoutes.some(
        (entry) => hasAccess(entry.groupId) && hasAccess(entry.itemId)
    )
}

/** Get the first accessible route for a module (for smart navigation) */
export function getFirstAccessibleRoute(
    moduleId: ModuleId,
    hasAccess: (id: string) => boolean
): string | null {
    // Use unsorted map to preserve navigation order (dashboard first)
    const moduleRoutes = routeAccessMapUnsorted.filter(
        (entry) => entry.moduleId === moduleId
    )
    const accessible = moduleRoutes.find(
        (entry) => hasAccess(entry.groupId) && hasAccess(entry.itemId)
    )
    return accessible?.path ?? null
}

/** Get denied modules set for external use */
export { getDeniedModules }

interface TemplateRouteGuardProps {
    children: React.ReactNode
}

export const TemplateRouteGuard: React.FC<TemplateRouteGuardProps> = ({
    children,
}) => {
    const { pathname } = useLocation()
    const hasAccess = useHasTemplateAccess()
    const isLoaded = useTemplateAccessStore((s) => s.isLoaded)
    const isDemoUser = !!useAuthStore((s) => s.user?.isDemoUser)

    const { isAllowed, deniedModuleId, isCrossModuleDetail } = useMemo(() => {
        if (!isLoaded)
            return {
                isAllowed: true,
                deniedModuleId: null,
                isCrossModuleDetail: false,
            }

        // Normalize: strip trailing slash for consistent matching
        const normalizedPath =
            pathname.length > 1 && pathname.endsWith('/')
                ? pathname.slice(0, -1)
                : pathname

        // 1. Module-level check
        const moduleId = getModuleFromPath(normalizedPath)

        // Block demo users from accessing the config module
        if (isDemoUser && moduleId === 'config') {
            logger.warn(
                'RouteGuard',
                `Config module blocked for demo user, url="${pathname}"`
            )
            return {
                isAllowed: false,
                deniedModuleId: 'config',
                isCrossModuleDetail: false,
            }
        }
        if (moduleId && !hasAccess(moduleId)) {
            // Before blocking, check if this is a detail route under a nav item
            // with allowDetailAccess. Cross-module entity links (e.g. viewing a
            // receipt from policy detail) should not require module list access.
            const parentEntry = routeAccessMap.find(
                (entry) =>
                    entry.allowDetailAccess &&
                    normalizedPath.startsWith(entry.path + '/')
            )
            if (parentEntry) {
                return {
                    isAllowed: true,
                    deniedModuleId: null,
                    isCrossModuleDetail: true,
                }
            }

            logger.warn(
                'RouteGuard',
                `Module access denied: module="${moduleId}", url="${pathname}"`
            )
            return {
                isAllowed: false,
                deniedModuleId: moduleId,
                isCrossModuleDetail: false,
            }
        }

        // 2. Item-level check — exact match against registered nav pages.
        //    Nav items define explicit pages (list, workspace, dashboard).
        //    Detail routes (/:id children) are NOT registered — they pass through.
        //    Sub-pages needing access control must have their own nav entry
        //    (e.g. endorsement-add with hidden: true).
        const match = routeAccessMap.find(
            (entry) => normalizedPath === entry.path
        )
        if (!match)
            return {
                isAllowed: true,
                deniedModuleId: null,
                isCrossModuleDetail: false,
            }

        if (!hasAccess(match.groupId) || !hasAccess(match.itemId)) {
            logger.warn(
                'RouteGuard',
                `Item access denied: group="${match.groupId}", item="${match.itemId}", url="${pathname}"`
            )
            return {
                isAllowed: false,
                deniedModuleId: match.moduleId,
                isCrossModuleDetail: false,
            }
        }

        return {
            isAllowed: true,
            deniedModuleId: null,
            isCrossModuleDetail: false,
        }
    }, [pathname, hasAccess, isLoaded, isDemoUser])

    // Track denied module to prevent infinite loops
    useEffect(() => {
        if (!isAllowed && deniedModuleId) {
            addDeniedModule(deniedModuleId)
        }
    }, [isAllowed, deniedModuleId])

    // NOTE: Do NOT clear denied modules here on successful navigation.
    // Clearing should only happen on:
    //   1. Logout (handled in authStore.logout)
    //   2. Manual module selection (handled in ModulePortal.handleManualModuleSelect)
    // Clearing here would cause race conditions with the ModulePortal's stale useMemo.

    if (!isAllowed) {
        return <Navigate to="/modules" replace />
    }

    return (
        <CrossModuleDetailContext.Provider value={isCrossModuleDetail}>
            {children}
        </CrossModuleDetailContext.Provider>
    )
}
