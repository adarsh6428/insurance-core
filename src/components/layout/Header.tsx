import {
    Bell,
    ChevronDown,
    LayoutDashboard,
    LogOut,
    Maximize2,
    Menu,
    Minimize2,
    Moon,
    // Search,
    Settings,
    Sun,
    User,
} from 'lucide-react'
import React, { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'

import { getFirstAccessibleRoute } from '@/components/layout/TemplateRouteGuard'
import { Badge } from '@/components/ui/Badge'
import { useTranslation } from '@/context/LanguageContext'
import { useDarkMode } from '@/hooks/useDarkMode'
import { useAuthStore } from '@/store/authStore'
import { useHasTemplateAccess } from '@/store/templateAccessStore'
import { useUIStore } from '@/store/uiStore'
import type { ModuleId } from '@/types/module.types'
import { SessionInfoBar } from './SessionInfoBar'

export const Header: React.FC = React.memo(() => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const location = useLocation()
    const { user, logout } = useAuthStore()
    const { sidebarOpen, toggleSidebar } = useUIStore()
    const { isDark, toggle: toggleDarkMode } = useDarkMode()
    const hasAccess = useHasTemplateAccess()
    const [showProfileMenu, setShowProfileMenu] = useState(false)
    const [isFullscreen, setIsFullscreen] = useState(
        !!document.fullscreenElement
    )
    // const [searchFocused, setSearchFocused] = useState(false)
    const dropdownRef = useRef<HTMLDivElement>(null)

    const isConfigRoute = location.pathname?.startsWith('/config')

    // Get current module from URL path
    const currentModule = location.pathname.split('/')[1] || 'product'
    const modulePrefix = [
        'product',
        'banking',
        'reinsurance',
        'config',
        'knowledgehub',
    ].includes(currentModule)
        ? `/${currentModule}`
        : '/product'

    // Check if currently on dashboard
    const isOnDashboard =
        location.pathname === '/' || location.pathname.endsWith('/dashboard')

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (
                dropdownRef.current &&
                !dropdownRef.current.contains(event.target as Node)
            ) {
                setShowProfileMenu(false)
            }
        }

        if (showProfileMenu) {
            document.addEventListener('mousedown', handleClickOutside)
        }
        return () =>
            document.removeEventListener('mousedown', handleClickOutside)
    }, [showProfileMenu])

    // Sync fullscreen state with browser
    useEffect(() => {
        const onFullscreenChange = () =>
            setIsFullscreen(!!document.fullscreenElement)
        document.addEventListener('fullscreenchange', onFullscreenChange)
        return () =>
            document.removeEventListener('fullscreenchange', onFullscreenChange)
    }, [])

    const toggleFullscreen = () => {
        if (document.fullscreenElement) {
            document.exitFullscreen()
        } else {
            document.documentElement.requestFullscreen()
        }
    }

    // Close on escape key
    useEffect(() => {
        const handleEscape = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setShowProfileMenu(false)
            }
        }
        document.addEventListener('keydown', handleEscape)
        return () => document.removeEventListener('keydown', handleEscape)
    }, [])

    const getRoleLabel = (role: string) => {
        const roleKeys: Record<string, string> = {
            SALES: 'roles.sales',
            BRKR: 'roles.broker',
            UW: 'roles.underwriter',
            HOUW: 'roles.headUnderwriter',
            OPS: 'roles.operations',
            FIN: 'roles.finance',
            ADMIN: 'roles.admin',
        }
        return t(roleKeys[role] || role)
    }

    // Get user initials for avatar
    const getInitials = (name?: string) => {
        if (!name) return 'U'
        const parts = name.split(' ').filter(Boolean)
        if (
            parts.length >= 2 &&
            parts[0]?.length > 0 &&
            parts[parts.length - 1]?.length > 0
        ) {
            return (
                (parts[0]?.[0] ?? '') + (parts[parts.length - 1]?.[0] ?? '')
            ).toUpperCase()
        }
        return (name.slice(0, 2) || 'U').toUpperCase()
    }

    return (
        <header
            className={`fixed top-0 right-0 h-14 bg-white/95 dark:bg-slate-800/95 border-b border-gray-200/80 dark:border-slate-700/80 flex items-center justify-between px-1 z-30 transition-[left] duration-300 left-0 ${
                sidebarOpen ? 'lg:left-64' : 'lg:left-14'
            }`}
        >
            {/* Left Section - Menu, Dashboard & Session Info */}
            <div className="flex items-center gap-1 min-w-0">
                {/* Mobile Menu Button */}
                <button
                    onClick={toggleSidebar}
                    className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-700/70 active:scale-95 transition-colors duration-200 lg:hidden"
                    aria-label={t('header.toggleMenu', 'Toggle menu')}
                >
                    <Menu className="w-4.5 h-4.5 text-gray-600 dark:text-gray-400" />
                </button>

                {/* Dashboard Button */}
                <button
                    onClick={() => {
                        // Navigate to first accessible route in current module
                        const moduleId = currentModule as ModuleId
                        const firstAccessibleRoute = getFirstAccessibleRoute(
                            moduleId,
                            hasAccess
                        )
                        navigate(firstAccessibleRoute || '/')
                    }}
                    className={`p-2 rounded-lg active:scale-95 transition-colors duration-200 group ${
                        isOnDashboard
                            ? 'bg-primary-50 dark:bg-primary-900-30'
                            : 'hover:bg-gray-100 dark:hover:bg-slate-700/70'
                    }`}
                    aria-label={t('header.dashboard', 'Go to Dashboard')}
                    title={t('header.dashboard', 'Dashboard')}
                >
                    <LayoutDashboard
                        className={`w-4 h-4 transition-colors ${
                            isOnDashboard
                                ? 'text-primary-600 dark:text-primary-400'
                                : 'text-gray-600 dark:text-gray-400 group-hover:text-gray-700 dark:group-hover:text-gray-300'
                        }`}
                    />
                </button>

                {/* Session Info Chips (config routes only) */}
                {isConfigRoute ? <SessionInfoBar /> : null}
            </div>

            {/* Search */}
            {/* <div className="flex-1 max-w-md hidden sm:block ml-3 lg:ml-0">
                <div className="relative group">
                    <Search
                        className={`absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 transition-colors duration-200 ${
                            searchFocused
                                ? 'text-primary-500 dark:text-primary-400'
                                : 'text-gray-500 dark:text-gray-400'
                        }`}
                    />
                    <input
                        type="text"
                        placeholder={t(
                            'header.searchPlaceholder',
                            'Search applications, customers...'
                        )}
                        onFocus={() => setSearchFocused(true)}
                        onBlur={() => setSearchFocused(false)}
                        className={`w-full pl-9 pr-3 py-2 bg-gray-50 dark:bg-slate-700/50 border rounded-lg text-sm font-body text-gray-900 dark:text-gray-100 placeholder:text-gray-400 dark:placeholder:text-gray-500 transition-all duration-200 ${
                            searchFocused
                                ? 'border-primary-300 dark:border-primary-600 ring-2 ring-primary-100 dark:ring-primary-900-30 bg-white dark:bg-slate-700'
                                : 'border-gray-200 dark:border-slate-600 hover:border-gray-300 dark:hover:border-slate-500'
                        } focus:outline-hidden`}
                    />
                </div>
            </div> */}

            {/* Right Section */}
            <div className="flex items-center gap-1.5 md:gap-2">
                {/* Mobile Search Button */}
                {/* <button
                    className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-700/70 transition-all duration-200 sm:hidden"
                    aria-label={t('common.search')}
                >
                    <Search className="w-4 h-4 text-gray-600 dark:text-gray-400" />
                </button> */}

                {/* Fullscreen Toggle */}
                <button
                    onClick={toggleFullscreen}
                    className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-700/70 active:scale-95 transition-colors duration-200 group"
                    aria-label={
                        isFullscreen
                            ? t('header.exitFullscreen', 'Exit fullscreen')
                            : t('header.fullscreen', 'Fullscreen')
                    }
                    title={
                        isFullscreen
                            ? t('header.exitFullscreen', 'Exit fullscreen')
                            : t('header.fullscreen', 'Fullscreen')
                    }
                >
                    {isFullscreen ? (
                        <Minimize2 className="w-4 h-4 text-gray-600 dark:text-gray-400 group-hover:text-gray-700 dark:group-hover:text-gray-300 transition-colors" />
                    ) : (
                        <Maximize2 className="w-4 h-4 text-gray-600 dark:text-gray-400 group-hover:text-gray-700 dark:group-hover:text-gray-300 transition-colors" />
                    )}
                </button>

                {/* Dark Mode Toggle */}
                <button
                    onClick={toggleDarkMode}
                    className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-700/70 active:scale-95 transition-colors duration-200 group"
                    aria-label={
                        isDark
                            ? t('header.lightMode', 'Switch to light mode')
                            : t('header.darkMode', 'Switch to dark mode')
                    }
                >
                    {isDark ? (
                        <Sun className="w-4 h-4 text-amber-500 group-hover:text-amber-400 transition-colors" />
                    ) : (
                        <Moon className="w-4 h-4 text-gray-600 dark:text-gray-400 group-hover:text-gray-700 dark:group-hover:text-gray-300 transition-colors" />
                    )}
                </button>

                {/* Notifications */}
                {/* <button
                    className="relative p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-700/70 active:scale-95 transition-colors duration-200 group"
                    aria-label={t('header.notifications')}
                >
                    <Bell className="w-4 h-4 text-gray-600 dark:text-gray-400 group-hover:text-gray-700 dark:group-hover:text-gray-300 transition-colors" />
                    <span className="absolute top-1.5 right-1.5 flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500 ring-2 ring-white dark:ring-slate-800"></span>
                    </span>
                </button> */}

                {/* Profile Dropdown */}
                <div className="relative" ref={dropdownRef}>
                    <button
                        onClick={() => setShowProfileMenu(!showProfileMenu)}
                        className={`flex items-center gap-2 p-1 pr-2 rounded-lg transition-colors duration-200 ${
                            showProfileMenu
                                ? 'bg-gray-100 dark:bg-slate-700'
                                : 'hover:bg-gray-100 dark:hover:bg-slate-700/70'
                        }`}
                        aria-expanded={showProfileMenu}
                        aria-haspopup="true"
                    >
                        {/* Avatar with initials */}
                        <div className="relative w-8 h-8 bg-linear-to-br from-primary-500 to-primary-600 dark:from-primary-400 dark:to-primary-600 rounded-lg flex items-center justify-center shadow-xs">
                            <span className="text-xs font-semibold text-white">
                                {getInitials(user?.name)}
                            </span>
                            {/* Online indicator */}
                            <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-500 rounded-full ring-2 ring-white dark:ring-slate-800" />
                        </div>

                        <div className="text-left hidden md:block">
                            <p className="text-sm font-medium text-gray-900 dark:text-gray-100 leading-tight">
                                {user?.name}
                            </p>
                            <p className="text-[11px] text-gray-500 dark:text-gray-400 leading-tight">
                                {user && getRoleLabel(user.role)}
                            </p>
                        </div>

                        <ChevronDown
                            className={`w-3.5 h-3.5 text-gray-500 dark:text-gray-400 transition-transform duration-200 ${
                                showProfileMenu ? 'rotate-180' : ''
                            }`}
                        />
                    </button>

                    {/* Dropdown Menu */}
                    <div
                        className={`absolute right-0 top-full mt-1.5 w-52 bg-white dark:bg-slate-800 rounded-lg shadow-lg shadow-gray-200/50 dark:shadow-slate-900/50 border border-gray-200 dark:border-slate-700 overflow-hidden transition-[opacity,transform] duration-200 origin-top-right ${
                            showProfileMenu
                                ? 'opacity-100 scale-100 translate-y-0'
                                : 'opacity-0 scale-95 -translate-y-2 pointer-events-none'
                        }`}
                    >
                        {/* User Info Header */}
                        <div className="px-3 py-2.5 bg-gray-50 dark:bg-slate-700/50 border-b border-gray-100 dark:border-slate-700">
                            <div className="flex items-center gap-2.5">
                                <div className="w-8 h-8 bg-linear-to-br from-primary-500 to-primary-600 dark:from-primary-400 dark:to-primary-600 rounded-lg flex items-center justify-center shadow-xs">
                                    <span className="text-xs font-semibold text-white">
                                        {getInitials(user?.name)}
                                    </span>
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 truncate">
                                        {user?.name}
                                    </p>
                                    <Badge
                                        size="sm"
                                        variant="primary"
                                        className="mt-0.5"
                                    >
                                        {user && getRoleLabel(user.role)}
                                    </Badge>
                                </div>
                            </div>
                        </div>

                        {/* Menu Items */}
                        <nav className="py-1">
                            <Link
                                to={`${modulePrefix}/profile`}
                                onClick={() => setShowProfileMenu(false)}
                                className="flex items-center gap-2.5 px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-700/70 transition-colors group"
                            >
                                <div className="w-7 h-7 rounded-md bg-gray-100 dark:bg-slate-700 flex items-center justify-center group-hover:bg-primary-50 dark:group-hover:bg-slate-600 transition-colors">
                                    <User className="w-3.5 h-3.5 text-gray-500 dark:text-gray-400 group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors" />
                                </div>
                                <div>
                                    <p className="font-medium text-sm">
                                        {t('header.myProfile', 'My Profile')}
                                    </p>
                                    <p className="text-[11px] text-gray-500 dark:text-gray-400">
                                        {t(
                                            'header.viewProfile',
                                            'View your profile'
                                        )}
                                    </p>
                                </div>
                            </Link>

                            <Link
                                to={`${modulePrefix}/settings`}
                                onClick={() => setShowProfileMenu(false)}
                                className="flex items-center gap-2.5 px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-700/70 transition-colors group"
                            >
                                <div className="w-7 h-7 rounded-md bg-gray-100 dark:bg-slate-700 flex items-center justify-center group-hover:bg-primary-50 dark:group-hover:bg-slate-600 transition-colors">
                                    <Settings className="w-3.5 h-3.5 text-gray-500 dark:text-gray-400 group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors" />
                                </div>
                                <div>
                                    <p className="font-medium text-sm">
                                        {t('header.settings', 'Settings')}
                                    </p>
                                    <p className="text-[11px] text-gray-500 dark:text-gray-400">
                                        {t(
                                            'header.manageAccount',
                                            'Manage your account'
                                        )}
                                    </p>
                                </div>
                            </Link>
                        </nav>

                        {/* Sign Out */}
                        <div className="border-t border-gray-100 dark:border-slate-700 p-1">
                            <button
                                onClick={() => {
                                    setShowProfileMenu(false)
                                    logout()
                                    navigate('/login', { replace: true })
                                }}
                                className="w-full flex items-center gap-2.5 px-2.5 py-2 text-sm rounded-md text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors group"
                            >
                                <div className="w-7 h-7 rounded-md bg-red-50 dark:bg-slate-700 flex items-center justify-center group-hover:bg-red-100 dark:group-hover:bg-slate-600 transition-colors">
                                    <LogOut className="w-3.5 h-3.5" />
                                </div>
                                <span className="font-medium">
                                    {t('auth.signOut', 'Sign Out')}
                                </span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </header>
    )
})

Header.displayName = 'Header'
