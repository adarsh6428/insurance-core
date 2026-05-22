/**
 * Module Portal - Premium module selection experience
 *
 * A refined gateway for users to select their workspace module.
 * Features luxury fintech aesthetic with elegant animations.
 */
import React, { useState, useEffect, useMemo, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { clsx } from 'clsx'
import {
    Shield,
    Building2,
    GitBranch,
    Settings,
    BookOpen,
    ArrowRight,
    LogOut,
    Moon,
    Sun,
    Check,
} from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { useAuthStore } from '@/store/authStore'
import { useModuleStore } from '@/store/moduleStore'
import { useThemeStore } from '@/store/themeStore'
import {
    useTemplateAccessStore,
    useHasTemplateAccess,
} from '@/store/templateAccessStore'
import {
    MODULES,
    getEnabledModules,
    isKnowledgeHubConsoleEnabled,
} from '@/config/modules'
import {
    getDeniedModules,
    hasAccessibleRoutes,
    getFirstAccessibleRoute,
    clearDeniedModules,
} from '@/components/layout/TemplateRouteGuard'
import type { Module, ModuleId } from '@/types/module.types'
import { useDarkMode } from '@/hooks/useDarkMode'
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher'
import { Button, IconButton } from '@/components/ui/Button'

// Module icon mapping
const moduleIcons: Record<ModuleId, React.ReactNode> = {
    product: <Shield className="w-8 h-8" />,
    banking: <Building2 className="w-8 h-8" />,
    reinsurance: <GitBranch className="w-8 h-8" />,
    config: <Settings className="w-8 h-8" />,
    knowledgehub: <BookOpen className="w-8 h-8" />,
}

// Module feature translation keys
const moduleFeatureKeys: Record<ModuleId, string[]> = {
    product: [
        'modules.features.product.quotes',
        'modules.features.product.policies',
        'modules.features.product.claims',
        'modules.features.product.service',
    ],
    banking: [
        'modules.features.banking.receipts',
        'modules.features.banking.deposits',
        'modules.features.banking.guarantees',
        'modules.features.banking.payouts',
    ],
    reinsurance: [
        'modules.features.reinsurance.treaties',
        'modules.features.reinsurance.programs',
        'modules.features.reinsurance.recovery',
        'modules.features.reinsurance.accounting',
    ],
    config: [
        'modules.features.config.products',
        'modules.features.config.keywords',
        'modules.features.config.rateTables',
        'modules.features.config.formulas',
    ],
    knowledgehub: [
        'modules.features.knowledgehub.documents',
        'modules.features.knowledgehub.categories',
        'modules.features.knowledgehub.search',
        'modules.features.knowledgehub.chat',
    ],
}

// Module color configurations
const moduleColors: Record<
    ModuleId,
    {
        gradient: string
        gradientHover: string
        iconBg: string
        ring: string
        dot: string
        shadow: string
    }
> = {
    product: {
        gradient: 'from-primary-600 via-primary-500 to-primary-600',
        gradientHover:
            'group-hover:from-primary-500 group-hover:via-primary-400 group-hover:to-primary-500',
        iconBg: 'bg-white/15',
        ring: 'ring-primary-400-30',
        dot: 'bg-primary-300',
        shadow: 'shadow-primary-500-20',
    },
    banking: {
        gradient: 'from-emerald-600 via-emerald-500 to-emerald-600',
        gradientHover:
            'group-hover:from-emerald-500 group-hover:via-emerald-400 group-hover:to-emerald-500',
        iconBg: 'bg-white/15',
        ring: 'ring-emerald-400/30',
        dot: 'bg-emerald-300',
        shadow: 'shadow-emerald-500/20',
    },
    reinsurance: {
        gradient: 'from-cyan-600 via-cyan-500 to-cyan-600',
        gradientHover:
            'group-hover:from-cyan-500 group-hover:via-cyan-400 group-hover:to-cyan-500',
        iconBg: 'bg-white/15',
        ring: 'ring-cyan-400/30',
        dot: 'bg-cyan-300',
        shadow: 'shadow-cyan-500/20',
    },
    config: {
        gradient: 'from-violet-600 via-violet-500 to-violet-600',
        gradientHover:
            'group-hover:from-violet-500 group-hover:via-violet-400 group-hover:to-violet-500',
        iconBg: 'bg-white/15',
        ring: 'ring-violet-400/30',
        dot: 'bg-violet-300',
        shadow: 'shadow-violet-500/20',
    },
    knowledgehub: {
        gradient: 'from-indigo-600 via-indigo-500 to-indigo-600',
        gradientHover:
            'group-hover:from-indigo-500 group-hover:via-indigo-400 group-hover:to-indigo-500',
        iconBg: 'bg-white/15',
        ring: 'ring-indigo-400/30',
        dot: 'bg-indigo-300',
        shadow: 'shadow-indigo-500/20',
    },
}

interface ModuleCardProps {
    module: Module
    index: number
    isSelected: boolean
    onSelect: (id: ModuleId) => void
}

const ModuleCard: React.FC<ModuleCardProps> = ({
    module,
    index,
    isSelected,
    onSelect,
}) => {
    const { t } = useTranslation()
    const featureKeys = moduleFeatureKeys[module.id]
    const colors = moduleColors[module.id]

    return (
        <button
            onClick={() => onSelect(module.id)}
            className={clsx(
                'group relative flex flex-col w-full rounded-2xl overflow-hidden',
                'transition-all duration-500 ease-out transform-gpu',
                'hover:scale-[1.02] hover:-translate-y-1',
                'focus:outline-hidden focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-100 dark:focus:ring-offset-slate-900',
                colors.ring,
                'animate-fade-in'
            )}
            style={{ animationDelay: `${index * 100}ms` }}
        >
            {/* Card background with gradient */}
            <div
                className={clsx(
                    'absolute inset-0 bg-linear-to-br transition-all duration-500',
                    colors.gradient,
                    colors.gradientHover
                )}
            />

            {/* Subtle pattern overlay */}
            <div
                className="absolute inset-0 opacity-[0.03]"
                style={{
                    backgroundImage: `radial-gradient(circle at 2px 2px, white 1px, transparent 1px)`,
                    backgroundSize: '24px 24px',
                }}
            />

            {/* Decorative orbs */}
            <div className="absolute -top-20 -right-20 w-40 h-40 bg-white/10 rounded-full blur-2xl transition-transform duration-700 group-hover:scale-150" />
            <div className="absolute -bottom-16 -left-16 w-32 h-32 bg-black/10 rounded-full blur-2xl" />

            {/* Shimmer effect */}
            <div
                className={clsx(
                    'absolute inset-0 bg-linear-to-r from-transparent via-white/10 to-transparent',
                    '-translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-in-out'
                )}
            />

            {/* Content */}
            <div className="relative z-10 p-6 sm:p-8 flex flex-col h-full min-h-[300px]">
                {/* Header row */}
                <div className="flex items-start justify-between mb-5">
                    <div
                        className={clsx(
                            'p-3.5 rounded-xl transition-all duration-300',
                            colors.iconBg,
                            'group-hover:scale-110 group-hover:bg-white/20'
                        )}
                    >
                        <div className="text-white">
                            {moduleIcons[module.id]}
                        </div>
                    </div>

                    {/* Selection indicator */}
                    <div
                        className={clsx(
                            'flex items-center justify-center w-6 h-6 rounded-full transition-all duration-300',
                            isSelected
                                ? 'bg-white text-emerald-600 scale-100'
                                : 'bg-white/20 text-white/60 scale-90 group-hover:scale-100'
                        )}
                    >
                        <Check className="w-4 h-4" />
                    </div>
                </div>

                {/* Title & Description */}
                <div className="mb-5">
                    <h2 className="text-xl sm:text-2xl font-display font-bold text-white mb-2 tracking-tight">
                        {t(`modules.${module.id}.name`, module.name)}
                    </h2>
                    <p className="text-white/75 text-sm font-body leading-relaxed">
                        {t(
                            `modules.${module.id}.description`,
                            module.description
                        )}
                    </p>
                </div>

                {/* Features */}
                <div className="flex-1">
                    <ul className="space-y-2">
                        {featureKeys.map((key, i) => (
                            <li
                                key={i}
                                className="flex items-center gap-2.5 text-white/85"
                            >
                                <span
                                    className={clsx(
                                        'w-1.5 h-1.5 rounded-full shrink-0',
                                        colors.dot
                                    )}
                                />
                                <span className="text-sm font-body">
                                    {t(key)}
                                </span>
                            </li>
                        ))}
                    </ul>
                </div>

                {/* Action footer */}
                <div className="mt-6 pt-5 border-t border-white/15">
                    <div className="flex items-center justify-between">
                        <span className="text-white font-medium text-sm font-body">
                            {t('modules.enterModule', 'Enter Module')}
                        </span>
                        <div
                            className={clsx(
                                'flex items-center justify-center w-10 h-10 rounded-full',
                                'bg-white/15 group-hover:bg-white/25 transition-all duration-300',
                                'group-hover:translate-x-1'
                            )}
                        >
                            <ArrowRight className="w-5 h-5 text-white" />
                        </div>
                    </div>
                </div>
            </div>
        </button>
    )
}

export const ModulePortal: React.FC = () => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const { user, logout } = useAuthStore()
    const { theme } = useThemeStore()
    const { setSelectedModule } = useModuleStore()
    const { isDark, toggle: toggleDarkMode } = useDarkMode()

    const isTemplateLoaded = useTemplateAccessStore((s) => s.isLoaded)
    const hasAccess = useHasTemplateAccess()

    const [selectedModule, setLocalSelectedModule] = useState<ModuleId | null>(
        null
    )
    const [isNavigating, setIsNavigating] = useState(false)

    // Track denied modules with state (sessionStorage changes don't trigger re-render)
    // Re-check on every render to catch updates from TemplateRouteGuard redirects
    const [deniedModules, setDeniedModules] = useState<Set<string>>(() =>
        getDeniedModules()
    )

    // Update denied modules when component mounts or when returning from a redirect
    useEffect(() => {
        const currentDenied = getDeniedModules()
        if (
            currentDenied.size !== deniedModules.size ||
            ![...currentDenied].every((m) => deniedModules.has(m))
        ) {
            setDeniedModules(currentDenied)
        }
    })

    // Memoize filtered modules — only include modules with accessible routes inside
    // Access is controlled by backend template, not user roles
    const isDemoUser = !!user?.isDemoUser
    const availableModules = useMemo(() => {
        return getEnabledModules().filter((m) => {
            // Hide config module for demo users
            if (isDemoUser && m.id === 'config') return false
            // Must have module-level access (from template)
            if (!hasAccess(m.id)) return false
            // KnowledgeHub requires additional console enablement after template access
            if (m.id === 'knowledgehub' && !isKnowledgeHubConsoleEnabled())
                return false
            // Must have at least one accessible route inside (prevents loop)
            if (!hasAccessibleRoutes(m.id, hasAccess)) return false
            return true
        })
    }, [hasAccess, isDemoUser])

    const handleModuleSelect = useCallback(
        (moduleId: ModuleId) => {
            setLocalSelectedModule(moduleId)
            setIsNavigating(true)
            setSelectedModule(moduleId)

            // Navigate to first accessible route instead of defaultRoute to prevent loops
            const firstAccessibleRoute = getFirstAccessibleRoute(
                moduleId,
                hasAccess
            )
            const module = MODULES[moduleId]
            const targetRoute = firstAccessibleRoute || module.defaultRoute

            setTimeout(() => {
                navigate(targetRoute)
            }, 400)
        },
        [navigate, setSelectedModule, hasAccess]
    )

    const handleLogout = useCallback(() => {
        clearDeniedModules()
        setDeniedModules(new Set()) // Also clear local state
        logout()
        navigate('/login')
    }, [logout, navigate])

    // Auto-select if only one module available (only after template is loaded)
    // Skip auto-select if module was previously denied (prevents loop)
    const singleModuleId = useMemo(() => {
        if (!isTemplateLoaded || availableModules.length !== 1) return null
        const moduleId = availableModules[0].id
        // Don't auto-select if this module was denied (caused a redirect)
        if (deniedModules.has(moduleId)) return null
        return moduleId
    }, [isTemplateLoaded, availableModules, deniedModules])

    useEffect(() => {
        if (singleModuleId) {
            handleModuleSelect(singleModuleId)
        }
    }, [singleModuleId, handleModuleSelect])

    // Clear denied modules when user manually selects (they chose to try)
    const handleManualModuleSelect = useCallback(
        (moduleId: ModuleId) => {
            clearDeniedModules()
            setDeniedModules(new Set()) // Also clear local state
            handleModuleSelect(moduleId)
        },
        [handleModuleSelect]
    )

    // Loading state while template access is being fetched or during navigation
    if (!isTemplateLoaded || isNavigating) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-900 transition-colors">
                <div className="flex flex-col items-center gap-4 animate-fade-in">
                    <div className="relative">
                        <div className="w-14 h-14 border-3 border-primary-200 dark:border-primary-800 rounded-full" />
                        <div className="absolute inset-0 w-14 h-14 border-3 border-primary-500 border-t-transparent rounded-full animate-spin" />
                    </div>
                    <p className="text-sm font-body text-slate-500 dark:text-slate-400">
                        {t('common.loading', 'Loading...')}
                    </p>
                </div>
            </div>
        )
    }

    return (
        <div className="min-h-screen flex flex-col relative overflow-hidden bg-slate-50 dark:bg-slate-900 transition-colors duration-300">
            {/* Background atmosphere */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
                {/* Gradient orbs */}
                <div className="absolute top-0 left-1/4 w-[600px] h-[600px] bg-primary-500-5 dark:bg-slate-700/20 rounded-full blur-3xl -translate-y-1/2" />
                <div className="absolute bottom-0 right-1/4 w-[500px] h-[500px] bg-emerald-500/5 dark:bg-emerald-500/10 rounded-full blur-3xl translate-y-1/2" />
                <div className="absolute top-1/2 right-0 w-[400px] h-[400px] bg-cyan-500/5 dark:bg-cyan-500/10 rounded-full blur-3xl translate-x-1/2" />

                {/* Subtle grid */}
                <div
                    className="absolute inset-0 opacity-[0.015] dark:opacity-[0.03]"
                    style={{
                        backgroundImage: `linear-gradient(to right, currentColor 1px, transparent 1px),
                             linear-gradient(to bottom, currentColor 1px, transparent 1px)`,
                        backgroundSize: '60px 60px',
                    }}
                />
            </div>

            {/* Header */}
            <header className="relative z-20 shrink-0">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
                    <div className="flex items-center justify-between">
                        {/* Logo & Brand */}
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-linear-to-br from-primary-500 to-primary-600 rounded-xl flex items-center justify-center shadow-lg shadow-primary-500-20">
                                <Shield className="w-5 h-5 text-white" />
                            </div>
                            <div className="hidden sm:block">
                                <h1 className="font-display font-bold text-slate-900 dark:text-white text-base">
                                    {theme.companyName}
                                </h1>
                                <p className="text-[10px] uppercase tracking-widest text-slate-400 dark:text-slate-500 font-body">
                                    {t(
                                        'modules.insurancePlatform',
                                        'Insurance Platform'
                                    )}
                                </p>
                            </div>
                        </div>

                        {/* Controls */}
                        <div className="flex items-center gap-2 sm:gap-3">
                            {/* Language Switcher */}
                            <LanguageSwitcher />

                            {/* Dark mode toggle */}
                            <IconButton
                                variant="ghost"
                                onClick={toggleDarkMode}
                                className={clsx(
                                    'rounded-xl',
                                    'bg-white dark:bg-slate-800 shadow-xs',
                                    'hover:shadow-md hover:scale-105',
                                    'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200',
                                    'border border-slate-200 dark:border-slate-700'
                                )}
                                title={
                                    isDark
                                        ? t('common.lightMode', 'Light Mode')
                                        : t('common.darkMode', 'Dark Mode')
                                }
                                aria-label={
                                    isDark
                                        ? t('common.lightMode', 'Light Mode')
                                        : t('common.darkMode', 'Dark Mode')
                                }
                                icon={
                                    isDark ? (
                                        <Sun className="w-4.5 h-4.5" />
                                    ) : (
                                        <Moon className="w-4.5 h-4.5" />
                                    )
                                }
                            />

                            {/* User menu */}
                            <div className="flex items-center gap-2 sm:gap-3 pl-2 sm:pl-3 border-l border-slate-200 dark:border-slate-700">
                                <div className="hidden sm:block text-right">
                                    <p className="font-medium text-sm text-slate-700 dark:text-slate-200 font-body">
                                        {user?.name}
                                    </p>
                                    <p className="text-xs text-slate-400 dark:text-slate-500 font-body">
                                        {user?.role}
                                    </p>
                                </div>
                                <IconButton
                                    variant="ghost"
                                    onClick={handleLogout}
                                    className={clsx(
                                        'rounded-xl',
                                        'bg-white dark:bg-slate-800 shadow-xs',
                                        'hover:shadow-md hover:scale-105',
                                        'text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400',
                                        'border border-slate-200 dark:border-slate-700'
                                    )}
                                    title={t('auth.logout', 'Sign Out')}
                                    aria-label={t('auth.logout', 'Sign Out')}
                                    icon={<LogOut className="w-4.5 h-4.5" />}
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </header>

            {/* Main Content */}
            <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
                {/* Title Section */}
                <div className="text-center mb-10 sm:mb-12 animate-fade-in max-w-2xl">
                    <h1 className="text-3xl sm:text-4xl lg:text-5xl font-display font-bold mb-4 text-slate-900 dark:text-white tracking-tight">
                        {t('modules.selectWorkspace', 'Select Your Workspace')}
                    </h1>
                    <p className="text-base sm:text-lg text-slate-500 dark:text-slate-400 font-body leading-relaxed">
                        {t(
                            'modules.selectDescription',
                            'Choose a module to begin. You can switch between modules anytime from the sidebar.'
                        )}
                    </p>
                </div>

                {/* Module Cards */}
                <div className="w-full max-w-6xl">
                    {availableModules.length === 0 ? (
                        /* No Access State */
                        <div className="flex flex-col items-center justify-center py-16 px-4 animate-fade-in">
                            <div className="w-20 h-20 bg-slate-100 dark:bg-slate-800 rounded-2xl flex items-center justify-center mb-6">
                                <Shield className="w-10 h-10 text-slate-400 dark:text-slate-500" />
                            </div>
                            <h2 className="text-xl sm:text-2xl font-display font-bold text-slate-700 dark:text-slate-300 mb-3 text-center">
                                {t('modules.noAccess', 'No Module Access')}
                            </h2>
                            <p className="text-slate-500 dark:text-slate-400 text-center max-w-md mb-6">
                                {t(
                                    'modules.noAccessDescription',
                                    'You do not have access to any modules. Please contact your administrator to request access.'
                                )}
                            </p>
                            <Button
                                variant="outline"
                                onClick={handleLogout}
                                icon={<LogOut className="w-4 h-4" />}
                                className={clsx(
                                    'rounded-xl',
                                    'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200',
                                    'hover:bg-slate-300 dark:hover:bg-slate-600',
                                    'border-transparent'
                                )}
                            >
                                {t('auth.logout', 'Sign Out')}
                            </Button>
                        </div>
                    ) : (
                        <div
                            className={clsx(
                                'grid gap-5 sm:gap-6',
                                availableModules.length === 1 &&
                                    'grid-cols-1 max-w-md mx-auto',
                                availableModules.length === 2 &&
                                    'grid-cols-1 md:grid-cols-2 max-w-3xl mx-auto',
                                availableModules.length >= 3 &&
                                    'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
                            )}
                        >
                            {availableModules.map((module, index) => (
                                <ModuleCard
                                    key={module.id}
                                    module={module}
                                    index={index}
                                    isSelected={selectedModule === module.id}
                                    onSelect={handleManualModuleSelect}
                                />
                            ))}
                        </div>
                    )}
                </div>

                {/* Help text */}
                <p
                    className="mt-10 sm:mt-12 text-sm text-slate-400 dark:text-slate-500 font-body animate-fade-in text-center"
                    style={{ animationDelay: '400ms' }}
                >
                    {t(
                        'modules.helpText',
                        'Need help? Contact your administrator for module access.'
                    )}
                </p>
            </main>

            {/* Footer */}
            <footer className="relative z-10 shrink-0 text-center py-4 px-4">
                <p className="text-xs text-slate-400 dark:text-slate-500 font-body">
                    &copy; {new Date().getFullYear()} {theme.companyName}.{' '}
                    {t('common.allRightsReserved', 'All rights reserved.')}
                </p>
            </footer>
        </div>
    )
}

export default ModulePortal
