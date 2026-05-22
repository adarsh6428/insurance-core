/**
 * Module Types - Multi-module architecture type definitions
 *
 * NOTE: Access control is handled entirely by backend template access.
 * The frontend no longer uses role-based filtering for modules or navigation.
 */
import type { LucideIcon } from 'lucide-react'

/**
 * Module identifier - the main application modules
 */
export type ModuleId =
    | 'product'
    | 'banking'
    | 'reinsurance'
    | 'config'
    | 'knowledgehub'

/**
 * Module definition - describes a top-level application module
 */
export interface Module {
    id: ModuleId
    name: string
    description: string
    icon: LucideIcon
    color: string // Tailwind color class prefix (e.g., 'primary', 'emerald', 'cyan')
    gradient: string // Gradient classes for card backgrounds
    basePath: string // Base URL path (e.g., '/product')
    defaultRoute: string // Default route after module selection (e.g., '/product/dashboard')
    enabled: boolean // Whether the module is enabled
}

/**
 * Navigation item within a module
 */
export interface ModuleNavItem {
    id: string
    path: string
    translationKey: string
    icon: LucideIcon
    /** Optional feature flag key - item hidden if feature is disabled */
    featureFlag?: string
    /** Hide from sidebar but still register in route guard for permission checks */
    hidden?: boolean
    /**
     * Allow unauthenticated detail-page access for child routes (e.g. /:id).
     * When true, the route guard skips access checks for paths that extend this
     * item's path — enabling cross-module entity links (e.g. viewing a receipt
     * detail from a policy page without requiring banking receipts list access).
     * The list page itself still requires full permission.
     */
    allowDetailAccess?: boolean
    /** Child items — makes this a collapsible sub-section header instead of a nav link */
    children?: ModuleNavItem[]
    /** Whether sub-section starts expanded (only used when children exists) */
    defaultExpanded?: boolean
}

/**
 * Navigation group within a module
 */
export interface ModuleNavGroup {
    id: string
    titleKey: string
    icon: LucideIcon
    items: ModuleNavItem[]
    defaultExpanded?: boolean
}

/**
 * Module navigation configuration
 */
export interface ModuleNavConfig {
    moduleId: ModuleId
    groups: ModuleNavGroup[]
}

/**
 * Module state in the store
 */
export interface ModuleState {
    selectedModule: ModuleId | null
    setSelectedModule: (moduleId: ModuleId) => void
    clearSelectedModule: () => void
}
