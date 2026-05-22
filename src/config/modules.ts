/**
 * Module Registry - Centralized module definitions
 *
 * This file defines all application modules (Product, Banking, Reinsurance)
 * and serves as the single source of truth for module configuration.
 *
 * NOTE: Module access is controlled entirely by backend template access (licencemoduleuimap).
 * The frontend no longer filters by user role - all access control comes from the template.
 */
import { Shield, Building2, GitBranch, Settings, BookOpen } from 'lucide-react'
import type { Module, ModuleId } from '@/types/module.types'

/**
 * Module Definitions
 *
 * Access is controlled by backend template (licencemoduleuimap + user's licence template).
 * Frontend displays modules based on template access, not user roles.
 */
export const MODULES: Record<ModuleId, Module> = {
    product: {
        id: 'product',
        name: 'Product',
        description:
            'Insurance product management - quotes, policies, claims, and customer service',
        icon: Shield,
        color: 'primary',
        gradient: 'from-primary-500 to-primary-700',
        basePath: '/product',
        defaultRoute: '/product/dashboard',
        enabled: true,
    },
    banking: {
        id: 'banking',
        name: 'Banking',
        description:
            'Financial operations - receipts, deposits, guarantees, payouts, operations, and accounting',
        icon: Building2,
        color: 'emerald',
        gradient: 'from-emerald-500 to-emerald-700',
        basePath: '/banking',
        defaultRoute: '/banking/dashboard',
        enabled: true,
    },
    reinsurance: {
        id: 'reinsurance',
        name: 'Reinsurance',
        description:
            'Reinsurance management - treaties, programs, claims recovery, and accounting',
        icon: GitBranch,
        color: 'cyan',
        gradient: 'from-cyan-500 to-cyan-700',
        basePath: '/reinsurance',
        defaultRoute: '/reinsurance/dashboard',
        enabled: true,
    },
    config: {
        id: 'config',
        name: 'Config',
        description:
            'Product configuration - keywords, rate tables, formulas, validation rules',
        icon: Settings,
        color: 'violet',
        gradient: 'from-violet-500 to-violet-700',
        basePath: '/config',
        defaultRoute: '/config',
        enabled: true,
    },
    knowledgehub: {
        id: 'knowledgehub',
        name: 'Knowledge Hub',
        description:
            'AI knowledge base management - documents, categories, and chat assistant',
        icon: BookOpen,
        color: 'amber',
        gradient: 'from-amber-500 to-amber-700',
        basePath: '/knowledgehub',
        defaultRoute: '/knowledgehub',
        // Disabled by default - enable from console: showKnowledgeBot()
        enabled:
            typeof window !== 'undefined' &&
            sessionStorage.getItem('knowledgehub_enabled') === 'true',
    },
}

/**
 * Get all enabled modules
 */
export const getEnabledModules = (): Module[] => {
    return Object.values(MODULES).filter((m) => m.enabled)
}

/**
 * Check if KnowledgeHub is enabled via console (showKnowledgeBot())
 */
export const isKnowledgeHubConsoleEnabled = (): boolean => {
    return (
        typeof window !== 'undefined' &&
        sessionStorage.getItem('knowledgehub_enabled') === 'true'
    )
}

/**
 * Get a module by ID
 */
export const getModuleById = (id: ModuleId): Module | undefined => {
    return MODULES[id]
}

/**
 * Module color utilities for dynamic styling
 */
export const getModuleColors = (moduleId: ModuleId) => {
    const module = MODULES[moduleId]
    if (!module) return null

    const colorMap: Record<
        string,
        { bg: string; text: string; border: string; bgLight: string }
    > = {
        primary: {
            bg: 'bg-primary-500',
            text: 'text-primary-600 dark:text-primary-400',
            border: 'border-primary-200 dark:border-primary-800',
            bgLight: 'bg-primary-50 dark:bg-primary-900-20',
        },
        emerald: {
            bg: 'bg-emerald-500',
            text: 'text-emerald-600 dark:text-emerald-400',
            border: 'border-emerald-200 dark:border-emerald-800',
            bgLight: 'bg-emerald-50 dark:bg-emerald-900/20',
        },
        cyan: {
            bg: 'bg-cyan-500',
            text: 'text-cyan-600 dark:text-cyan-400',
            border: 'border-cyan-200 dark:border-cyan-800',
            bgLight: 'bg-cyan-50 dark:bg-cyan-900/20',
        },
        violet: {
            bg: 'bg-violet-500',
            text: 'text-violet-600 dark:text-violet-400',
            border: 'border-violet-200 dark:border-violet-800',
            bgLight: 'bg-violet-50 dark:bg-violet-900/20',
        },
        amber: {
            bg: 'bg-amber-500',
            text: 'text-amber-600 dark:text-amber-400',
            border: 'border-amber-200 dark:border-amber-800',
            bgLight: 'bg-amber-50 dark:bg-amber-900/20',
        },
    }

    return colorMap[module.color] || colorMap.primary
}
