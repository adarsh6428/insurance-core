/**
 * CrossModuleDetailContext - Signals when the user is viewing a detail page
 * in a module they don't normally have access to (cross-module navigation).
 *
 * When true, component-level permission checks (AccessControl, usePermission)
 * grant full read access — the user reached this page via an explicit
 * `allowDetailAccess` nav item (e.g., clicking a receipt ID from policy detail).
 *
 * Populated by TemplateRouteGuard. Consumed by usePermission.
 */
import { createContext, useContext } from 'react'

export const CrossModuleDetailContext = createContext<boolean>(false)

export function useIsCrossModuleDetail(): boolean {
    return useContext(CrossModuleDetailContext)
}
