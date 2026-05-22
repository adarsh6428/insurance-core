/**
 * Module-aware Sidebar Component
 *
 * Displays navigation based on the selected module (Product, Banking, Reinsurance).
 * Includes a module switcher at the top for quick module navigation.
 */
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher'
import { MODULES, getEnabledModules } from '@/config/modules'
import { getNavGroupsForModule } from '@/config/navigation'
import { useTranslation } from '@/context/LanguageContext'
import { useNavigationBreadcrumb } from '@/context/NavigationBreadcrumbContext'
import { useCurrentModule } from '@/hooks/useCurrentModule'
import { storage } from '@/hooks/useStorage'
import {
    useAuthStore,
    useModuleStore,
    useThemeStore,
    useUIStore,
} from '@/store'
import { useHasTemplateAccess } from '@/store/templateAccessStore'
import type { ModuleId, ModuleNavGroup } from '@/types/module.types'
import { clsx } from 'clsx'
import {
    BookOpen,
    Building2,
    ChevronDown,
    ChevronRight,
    GitBranch,
    Globe,
    Landmark as LogoIcon,
    PanelLeft,
    PanelLeftClose,
    Repeat,
    Settings,
    Shield,
    X,
} from 'lucide-react'
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'

// Module icons mapping
const moduleIcons: Record<ModuleId, React.ReactNode> = {
    product: <Shield className="w-4 h-4" />,
    banking: <Building2 className="w-4 h-4" />,
    reinsurance: <GitBranch className="w-4 h-4" />,
    config: <Settings className="w-4 h-4" />,
    knowledgehub: <BookOpen className="w-4 h-4" />,
}

const STORAGE_KEY = 'sidebar-expanded-groups'

const CONFIG_SETUP_TYPE_MAP: Record<string, string> = {
    lobSetup: 'LOBSETUP',
    productSetup: 'PRODUCTSETUP',
}

export const ModuleSidebar: React.FC = React.memo(() => {
    const { t } = useTranslation()
    const { markSidebarNavigation } = useNavigationBreadcrumb()
    const location = useLocation()
    const navigate = useNavigate()
    // Note: useAuthStore removed - access is now controlled by backend template
    const { selectedConfig, setSelectedConfig, user } = useAuthStore()
    const { sidebarOpen, toggleSidebar, setSidebarOpen } = useUIStore()

    // Close sidebar on mobile after navigation
    const closeSidebarOnMobile = useCallback(() => {
        if (typeof window !== 'undefined' && window.innerWidth < 768) {
            setSidebarOpen(false)
        }
    }, [setSidebarOpen])

    // Reset selectedConfig keeping only regcode, companycode, appcode, regtype
    const resetConfigOnNavigation = useCallback(() => {
        setSelectedConfig({
            regcode: selectedConfig.regcode,
            companycode: selectedConfig.companycode,
            appcode: selectedConfig.appcode,
            regtype: selectedConfig.regtype,
            lob: null,
            sublob: null,
            productid: null,
            productname: null,
            prodtype: null,
            transactioncode: null,
            transactionname: null,
            calcstep: null,
            riderid: null,
            versionid: null,
            ratetype: null,
            formulasgroupid: null,
            templateuid: null,
            templateproductaccessuid: null,
            from: null,
        })
    }, [
        selectedConfig.regcode,
        selectedConfig.companycode,
        selectedConfig.appcode,
        selectedConfig.regtype,
        setSelectedConfig,
    ])

    const { theme } = useThemeStore()
    const { selectedModule: storedModule, setSelectedModule } = useModuleStore()

    // Get current module from URL (source of truth) - avoids flicker on module switch
    const currentModuleFromUrl = useCurrentModule()

    // Use URL module as primary, fall back to store for edge cases
    const selectedModule = currentModuleFromUrl || storedModule

    // Module switcher dropdown state
    const [showModuleSwitcher, setShowModuleSwitcher] = useState(false)

    // Initialize expanded state from storage or defaults
    const [expandedGroups, setExpandedGroups] = useState<Set<string>>(() => {
        const saved = storage.getData<string[]>(STORAGE_KEY, null, 'local')
        if (saved) {
            return new Set(saved)
        }
        return new Set()
    })

    // Tooltip state for collapsed sidebar
    const [tooltip, setTooltip] = useState<{
        label: string
        top: number
    } | null>(null)

    // Template-based access filtering (reactive — ref changes when data changes)
    const hasAccess = useHasTemplateAccess()

    // Get navigation groups for the selected module
    const navGroups: ModuleNavGroup[] = selectedModule
        ? getNavGroupsForModule(selectedModule)
        : []

    // Get available modules filtered by template access (no role filtering)
    const isDemoUser = !!user?.isDemoUser
    const availableModules = useMemo(
        () =>
            getEnabledModules().filter((m) => {
                if (isDemoUser && m.id === 'config') return false
                return hasAccess(m.id)
            }),
        [hasAccess, isDemoUser]
    )

    // Current module info
    const currentModule = selectedModule ? MODULES[selectedModule] : null

    // Save expanded state to storage
    useEffect(() => {
        storage.setData(STORAGE_KEY, [...expandedGroups], 'local')
    }, [expandedGroups])

    // Helper: check if a path is active (exact match or child route)
    const isPathActive = useCallback(
        (path: string) =>
            location.pathname === path ||
            location.pathname.startsWith(path + '/'),
        [location.pathname]
    )

    // Auto-expand groups with defaultExpanded or active items (including nested children)
    useEffect(() => {
        const groupsToExpand: string[] = []

        navGroups.forEach((group) => {
            if (group.defaultExpanded) {
                groupsToExpand.push(group.id)
            }

            group.items.forEach((item) => {
                if (item.children?.length) {
                    const childActive = item.children.some((child) =>
                        isPathActive(child.path)
                    )
                    if (childActive) {
                        groupsToExpand.push(group.id) // expand parent group
                        groupsToExpand.push(item.id) // expand sub-section
                    }
                } else if (isPathActive(item.path)) {
                    groupsToExpand.push(group.id)
                }
            })
        })

        if (groupsToExpand.length > 0) {
            setExpandedGroups((prev) => new Set([...prev, ...groupsToExpand]))
        }
    }, [location.pathname, navGroups, isPathActive])

    const toggleGroup = useCallback((groupId: string) => {
        setExpandedGroups((prev) => {
            const next = new Set(prev)
            if (next.has(groupId)) {
                next.delete(groupId)
            } else {
                next.add(groupId)
            }
            return next
        })
    }, [])

    const handleMouseEnter = (
        e: React.MouseEvent<HTMLAnchorElement | HTMLButtonElement>,
        label: string
    ) => {
        if (sidebarOpen) return
        const rect = e.currentTarget.getBoundingClientRect()
        setTooltip({ label, top: rect.top + rect.height / 2 })
    }

    const handleModuleSwitch = (moduleId: ModuleId) => {
        markSidebarNavigation()
        sessionStorage.removeItem('configSetupType')
        setSelectedModule(moduleId)
        setShowModuleSwitcher(false)
        const module = MODULES[moduleId]
        navigate(module.defaultRoute)
    }

    // Filter groups and items based on feature flags and template access (no role filtering)
    const filteredGroups = useMemo(
        () =>
            navGroups
                .filter((group) => hasAccess(group.id))
                .map((group) => ({
                    ...group,
                    items: group.items
                        .filter((item) => !item.hidden && hasAccess(item.id))
                        .map((item) =>
                            item.children
                                ? {
                                      ...item,
                                      children: item.children.filter((c) =>
                                          hasAccess(c.id)
                                      ),
                                  }
                                : item
                        )
                        .filter(
                            (item) => !item.children || item.children.length > 0
                        ),
                }))
                .filter((group) => group.items.length > 0),
        [navGroups, hasAccess]
    )

    // Check if current path exactly matches any nav item (to avoid startsWith false positives)
    const hasExactNavMatch = useMemo(
        () =>
            filteredGroups.some((group) =>
                group.items.some((item) =>
                    item.children?.length
                        ? item.children.some(
                              (c) => location.pathname === c.path
                          )
                        : location.pathname === item.path
                )
            ),
        [filteredGroups, location.pathname]
    )

    const isActive = (path: string) => {
        if (location.pathname === path) return true
        // Only use startsWith if no nav item exactly matches current path
        // This prevents /payouts highlighting when on /payouts/workspace
        if (hasExactNavMatch) return false
        return location.pathname.startsWith(path + '/')
    }

    // Module card colors for dropdown (distinct per module)
    const getModuleCardColor = (moduleId: ModuleId) => {
        const colorMap: Record<ModuleId, string> = {
            product: 'bg-primary-500',
            banking: 'bg-emerald-500',
            reinsurance: 'bg-cyan-500',
            config: 'bg-violet-500',
            knowledgehub: 'bg-indigo-500',
        }
        return colorMap[moduleId]
    }

    // Theme colors for sidebar navigation (consistent branding)
    const themeColors = {
        bg: 'bg-primary-500',
        text: 'text-primary-600 dark:text-primary-400',
        border: 'border-primary-500',
    }

    // Current module's card color for the switcher button
    const currentModuleCardColor = selectedModule
        ? getModuleCardColor(selectedModule)
        : null

    return (
        <>
            {/* Mobile backdrop with blur */}
            <div
                className={clsx(
                    'fixed inset-0 bg-black/40 z-30 lg:hidden transition-opacity duration-300',
                    sidebarOpen
                        ? 'opacity-100'
                        : 'opacity-0 pointer-events-none'
                )}
                onClick={toggleSidebar}
            />

            <aside
                className={clsx(
                    'fixed left-0 top-0 h-screen bg-white/95 dark:bg-slate-800/95 border-r border-gray-200/80 dark:border-slate-700/80 transition-[width] duration-300 ease-out z-40 flex flex-col',
                    sidebarOpen
                        ? 'translate-x-0 w-64'
                        : '-translate-x-full lg:translate-x-0 lg:w-14',
                    'lg:translate-x-0'
                )}
            >
                {/* Logo Header */}
                <div
                    className={clsx(
                        'h-14 flex items-center border-b border-gray-200/80 dark:border-slate-700/80 shrink-0',
                        sidebarOpen
                            ? 'justify-between px-3'
                            : 'justify-center px-2'
                    )}
                >
                    {/* Logo - only show when expanded */}
                    {sidebarOpen && (
                        <div className="flex items-center gap-2.5 overflow-hidden">
                            <div
                                className={clsx(
                                    'w-9 h-9 rounded-lg flex items-center justify-center shadow-xs shrink-0',
                                    themeColors.bg
                                )}
                            >
                                <LogoIcon className="w-4.5 h-4.5 text-white" />
                            </div>
                            <div className="min-w-0">
                                <h1 className="font-display font-bold text-gray-900 dark:text-gray-100 text-sm truncate">
                                    {theme.companyName}
                                </h1>
                                <p
                                    className={clsx(
                                        'text-[10px] font-medium uppercase tracking-wider',
                                        themeColors.text
                                    )}
                                >
                                    {currentModule?.name || 'Insurance'}
                                </p>
                            </div>
                        </div>
                    )}

                    <button
                        onClick={toggleSidebar}
                        className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-700/70 active:scale-95 transition-colors duration-200"
                        aria-label={
                            sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'
                        }
                    >
                        <span className="hidden lg:block">
                            {sidebarOpen ? (
                                <PanelLeftClose className="w-4.5 h-4.5 text-gray-500 dark:text-gray-400" />
                            ) : (
                                <PanelLeft className="w-4.5 h-4.5 text-gray-500 dark:text-gray-400" />
                            )}
                        </span>
                        <span className="lg:hidden">
                            <X className="w-4.5 h-4.5 text-gray-500 dark:text-gray-400" />
                        </span>
                    </button>
                </div>

                {/* Module Switcher */}
                {sidebarOpen &&
                    currentModule &&
                    availableModules.length > 1 && (
                        <div className="px-2.5 py-2 border-b border-gray-200/80 dark:border-slate-700/80">
                            <div className="relative">
                                <button
                                    onClick={() =>
                                        setShowModuleSwitcher(
                                            !showModuleSwitcher
                                        )
                                    }
                                    className={clsx(
                                        'w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg transition-colors',
                                        'bg-gray-50 dark:bg-slate-700/50 hover:bg-gray-100 dark:hover:bg-slate-700',
                                        'border border-gray-200 dark:border-slate-600'
                                    )}
                                >
                                    <div className="flex items-center gap-2">
                                        <div
                                            className={clsx(
                                                'p-1.5 rounded-md',
                                                currentModuleCardColor
                                            )}
                                        >
                                            <span className="text-white">
                                                {selectedModule
                                                    ? moduleIcons[
                                                          selectedModule
                                                      ]
                                                    : null}
                                            </span>
                                        </div>
                                        <span className="text-sm font-medium text-gray-700 dark:text-gray-200">
                                            {currentModule.name}
                                        </span>
                                    </div>
                                    <Repeat className="w-4 h-4 text-gray-400 dark:text-gray-500" />
                                </button>

                                {/* Module dropdown */}
                                {showModuleSwitcher && (
                                    <>
                                        <div
                                            className="fixed inset-0 z-10"
                                            onClick={() =>
                                                setShowModuleSwitcher(false)
                                            }
                                        />
                                        <div className="absolute top-full left-0 right-0 mt-1 z-20 bg-white dark:bg-slate-800 rounded-lg shadow-xl border border-gray-200 dark:border-slate-700 overflow-hidden">
                                            {availableModules.map((module) => (
                                                <button
                                                    key={module.id}
                                                    onClick={() =>
                                                        handleModuleSwitch(
                                                            module.id
                                                        )
                                                    }
                                                    className={clsx(
                                                        'w-full flex items-center gap-2 px-3 py-2.5 text-left transition-colors',
                                                        module.id ===
                                                            selectedModule
                                                            ? 'bg-gray-100 dark:bg-slate-700'
                                                            : 'hover:bg-gray-50 dark:hover:bg-slate-700/50'
                                                    )}
                                                >
                                                    <div
                                                        className={clsx(
                                                            'p-1.5 rounded-md',
                                                            getModuleCardColor(
                                                                module.id
                                                            )
                                                        )}
                                                    >
                                                        <span className="text-white">
                                                            {
                                                                moduleIcons[
                                                                    module.id
                                                                ]
                                                            }
                                                        </span>
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <p className="text-sm font-medium text-gray-700 dark:text-gray-200">
                                                            {module.name}
                                                        </p>
                                                        <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                                                            {module.description.substring(
                                                                0,
                                                                40
                                                            )}
                                                            ...
                                                        </p>
                                                    </div>
                                                    {module.id ===
                                                        selectedModule && (
                                                        <div className="w-2 h-2 rounded-full bg-primary-500" />
                                                    )}
                                                </button>
                                            ))}
                                        </div>
                                    </>
                                )}
                            </div>
                        </div>
                    )}

                {/* Navigation with Groups */}
                <nav
                    className={clsx(
                        'flex-1 py-2 overflow-y-auto',
                        sidebarOpen ? 'px-2.5' : 'px-1.5'
                    )}
                >
                    <div className="space-y-1.5">
                        {filteredGroups.map((group, groupIndex) => {
                            const isExpanded = expandedGroups.has(group.id)
                            const hasActiveChild = group.items.some((item) =>
                                item.children?.length
                                    ? item.children.some((c) =>
                                          isActive(c.path)
                                      )
                                    : isActive(item.path)
                            )
                            const GroupIcon = group.icon

                            return (
                                <div
                                    key={group.id}
                                    className="animate-fade-in"
                                    style={{
                                        animationDelay: `${groupIndex * 50}ms`,
                                    }}
                                >
                                    {/* Group Header - Only show when sidebar is open */}
                                    {sidebarOpen ? (
                                        <button
                                            onClick={() =>
                                                toggleGroup(group.id)
                                            }
                                            className={clsx(
                                                'w-full flex items-center justify-between px-2.5 py-1.5 rounded-md transition-colors duration-200',
                                                hasActiveChild
                                                    ? themeColors.text
                                                    : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-700/50'
                                            )}
                                        >
                                            <span className="flex items-center gap-2">
                                                <GroupIcon className="w-5 h-5" />
                                                <span className="text-label">
                                                    {t(group.titleKey)}
                                                </span>
                                            </span>
                                            {isExpanded ? (
                                                <ChevronDown className="w-3.5 h-3.5" />
                                            ) : (
                                                <ChevronRight className="w-3.5 h-3.5" />
                                            )}
                                        </button>
                                    ) : (
                                        // Collapsed: Show group icon as separator
                                        <div
                                            className={clsx(
                                                'hidden lg:flex justify-center py-0.5',
                                                groupIndex > 0 &&
                                                    'border-t border-gray-200 dark:border-slate-700 mt-0.5 pt-1'
                                            )}
                                        >
                                            <button
                                                onMouseEnter={(e) =>
                                                    handleMouseEnter(
                                                        e,
                                                        t(group.titleKey)
                                                    )
                                                }
                                                onMouseLeave={() =>
                                                    setTooltip(null)
                                                }
                                                className={clsx(
                                                    'p-1 rounded-md transition-colors',
                                                    hasActiveChild
                                                        ? themeColors.text
                                                        : 'text-gray-500 dark:text-gray-400'
                                                )}
                                            >
                                                <GroupIcon className="w-5 h-5" />
                                            </button>
                                        </div>
                                    )}

                                    {/* Group Items */}
                                    <div
                                        className={clsx(
                                            'overflow-hidden transition-[max-height] duration-300',
                                            sidebarOpen
                                                ? isExpanded
                                                    ? 'max-h-[2000px] opacity-100 mt-0.5'
                                                    : 'max-h-0 opacity-0'
                                                : 'lg:hidden'
                                        )}
                                    >
                                        <ul
                                            className={clsx(
                                                'space-y-0.5',
                                                sidebarOpen && 'ml-1.5'
                                            )}
                                        >
                                            {group.items.map((item) => {
                                                const label = t(
                                                    item.translationKey
                                                )
                                                const ItemIcon = item.icon

                                                // Sub-section with children — collapsible header + nested items
                                                if (item.children?.length) {
                                                    const isSubExpanded =
                                                        expandedGroups.has(
                                                            item.id
                                                        )
                                                    const hasActiveSubChild =
                                                        item.children.some(
                                                            (c) =>
                                                                isActive(c.path)
                                                        )

                                                    return (
                                                        <li key={item.id}>
                                                            {/* Sub-section header */}
                                                            <button
                                                                onClick={() =>
                                                                    toggleGroup(
                                                                        item.id
                                                                    )
                                                                }
                                                                className={clsx(
                                                                    'w-full flex items-center justify-between px-2.5 py-1 rounded-md transition-colors duration-200',
                                                                    hasActiveSubChild
                                                                        ? themeColors.text
                                                                        : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-700/50'
                                                                )}
                                                            >
                                                                <span className="flex items-center gap-2">
                                                                    <ItemIcon className="w-3.5 h-3.5" />
                                                                    <span className="text-xs font-semibold uppercase tracking-wider">
                                                                        {label}
                                                                    </span>
                                                                </span>
                                                                {isSubExpanded ? (
                                                                    <ChevronDown className="w-3 h-3" />
                                                                ) : (
                                                                    <ChevronRight className="w-3 h-3" />
                                                                )}
                                                            </button>

                                                            {/* Sub-section children */}
                                                            <div
                                                                className={clsx(
                                                                    'overflow-hidden transition-[max-height] duration-300',
                                                                    isSubExpanded
                                                                        ? 'max-h-[500px] opacity-100 mt-0.5'
                                                                        : 'max-h-0 opacity-0'
                                                                )}
                                                            >
                                                                <ul className="space-y-0.5 ml-2">
                                                                    {item.children.map(
                                                                        (
                                                                            child
                                                                        ) => {
                                                                            const childActive =
                                                                                isActive(
                                                                                    child.path
                                                                                )
                                                                            const childLabel =
                                                                                t(
                                                                                    child.translationKey
                                                                                )
                                                                            const ChildIcon =
                                                                                child.icon

                                                                            return (
                                                                                <li
                                                                                    key={
                                                                                        child.id
                                                                                    }
                                                                                >
                                                                                    <Link
                                                                                        to={
                                                                                            child.path
                                                                                        }
                                                                                        onClick={() => {
                                                                                            markSidebarNavigation()
                                                                                            closeSidebarOnMobile()
                                                                                            if (
                                                                                                child.path.startsWith(
                                                                                                    '/config'
                                                                                                )
                                                                                            )
                                                                                                resetConfigOnNavigation()
                                                                                            sessionStorage.removeItem(
                                                                                                'configSetupType'
                                                                                            )
                                                                                        }}
                                                                                        className={clsx(
                                                                                            'group relative flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg transition-colors duration-200',
                                                                                            childActive
                                                                                                ? 'bg-secondary-50 dark:bg-slate-700 text-secondary-700 dark:text-secondary-300 ring-1 ring-secondary-200 dark:ring-slate-600'
                                                                                                : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-700 hover:text-gray-900 dark:hover:text-gray-200'
                                                                                        )}
                                                                                    >
                                                                                        {childActive && (
                                                                                            <div
                                                                                                className={clsx(
                                                                                                    'absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-4 rounded-r-full',
                                                                                                    themeColors.bg
                                                                                                )}
                                                                                            />
                                                                                        )}
                                                                                        <div
                                                                                            className={clsx(
                                                                                                'shrink-0 w-7 h-7 rounded-md flex items-center justify-center transition-colors duration-200',
                                                                                                childActive
                                                                                                    ? 'bg-secondary-100 dark:bg-slate-600'
                                                                                                    : 'bg-gray-100 dark:bg-slate-700 group-hover:bg-gray-200 dark:group-hover:bg-slate-600'
                                                                                            )}
                                                                                        >
                                                                                            <ChildIcon className="w-4 h-4" />
                                                                                        </div>
                                                                                        <span
                                                                                            className={clsx(
                                                                                                'text-[13px] transition-colors duration-200 truncate',
                                                                                                childActive
                                                                                                    ? 'font-semibold'
                                                                                                    : 'font-medium'
                                                                                            )}
                                                                                        >
                                                                                            {
                                                                                                childLabel
                                                                                            }
                                                                                        </span>
                                                                                    </Link>
                                                                                </li>
                                                                            )
                                                                        }
                                                                    )}
                                                                </ul>
                                                            </div>
                                                        </li>
                                                    )
                                                }

                                                // Regular item without children
                                                const active = isActive(
                                                    item.path
                                                )

                                                return (
                                                    <li key={item.id}>
                                                        <Link
                                                            to={item.path}
                                                            onClick={() => {
                                                                markSidebarNavigation()
                                                                closeSidebarOnMobile()
                                                                if (
                                                                    item.path.startsWith(
                                                                        '/config'
                                                                    )
                                                                )
                                                                    resetConfigOnNavigation()
                                                                if (
                                                                    CONFIG_SETUP_TYPE_MAP[
                                                                        item.id
                                                                    ]
                                                                ) {
                                                                    sessionStorage.setItem(
                                                                        'configSetupType',
                                                                        CONFIG_SETUP_TYPE_MAP[
                                                                            item
                                                                                .id
                                                                        ]
                                                                    )
                                                                } else {
                                                                    sessionStorage.removeItem(
                                                                        'configSetupType'
                                                                    )
                                                                }
                                                            }}
                                                            onMouseEnter={(e) =>
                                                                handleMouseEnter(
                                                                    e,
                                                                    label
                                                                )
                                                            }
                                                            onMouseLeave={() =>
                                                                setTooltip(null)
                                                            }
                                                            className={clsx(
                                                                'group relative flex items-center rounded-lg transition-colors duration-200',
                                                                sidebarOpen
                                                                    ? 'gap-2.5 px-2.5 py-1.5'
                                                                    : 'justify-center p-2 lg:p-1.5',
                                                                active
                                                                    ? 'bg-secondary-50 dark:bg-slate-700 text-secondary-700 dark:text-secondary-300 ring-1 ring-secondary-200 dark:ring-slate-600'
                                                                    : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-700 hover:text-gray-900 dark:hover:text-gray-200'
                                                            )}
                                                        >
                                                            {/* Active Indicator */}
                                                            {active && (
                                                                <div
                                                                    className={clsx(
                                                                        'absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-4 rounded-r-full',
                                                                        themeColors.bg
                                                                    )}
                                                                />
                                                            )}

                                                            {/* Icon Container */}
                                                            <div
                                                                className={clsx(
                                                                    'shrink-0 w-7 h-7 rounded-md flex items-center justify-center transition-colors duration-200',
                                                                    active
                                                                        ? 'bg-secondary-100 dark:bg-slate-600'
                                                                        : 'bg-gray-100 dark:bg-slate-700 group-hover:bg-gray-200 dark:group-hover:bg-slate-600'
                                                                )}
                                                            >
                                                                <ItemIcon className="w-4 h-4" />
                                                            </div>

                                                            {/* Label */}
                                                            {sidebarOpen && (
                                                                <span
                                                                    className={clsx(
                                                                        'text-[13px] transition-colors duration-200 truncate',
                                                                        active
                                                                            ? 'font-semibold'
                                                                            : 'font-medium'
                                                                    )}
                                                                >
                                                                    {label}
                                                                </span>
                                                            )}
                                                        </Link>
                                                    </li>
                                                )
                                            })}
                                        </ul>
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                </nav>

                {/* Footer */}
                <div
                    className={clsx(
                        'border-t border-gray-200/80 dark:border-slate-700/80 transition-[padding] duration-300 shrink-0',
                        sidebarOpen ? 'p-2.5' : 'p-1'
                    )}
                >
                    {sidebarOpen ? (
                        <div className="px-1.5">
                            <LanguageSwitcher openDirection="up" showLabel />
                        </div>
                    ) : (
                        <div className="hidden lg:flex justify-center">
                            <button
                                onClick={toggleSidebar}
                                className="p-1.5 text-slate-400 hover:text-primary-600 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-md transition-colors"
                                title={t('language.selectLanguage', 'Language')}
                            >
                                <Globe className="w-4 h-4" />
                            </button>
                        </div>
                    )}
                </div>

                {/* Tooltip */}
                {tooltip && !sidebarOpen && (
                    <div
                        className="fixed left-14 ml-2 px-3 py-1.5 bg-gray-900 dark:bg-slate-700 text-white text-sm font-medium rounded-lg shadow-lg whitespace-nowrap z-50 pointer-events-none"
                        style={{
                            top: tooltip.top,
                            transform: 'translateY(-50%)',
                        }}
                    >
                        {tooltip.label}
                        <span className="absolute left-0 top-1/2 -translate-x-1 -translate-y-1/2 border-4 border-transparent border-r-gray-900 dark:border-r-gray-700" />
                    </div>
                )}
            </aside>
        </>
    )
})

ModuleSidebar.displayName = 'ModuleSidebar'

export default ModuleSidebar
