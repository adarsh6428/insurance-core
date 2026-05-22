/**
 * GTLEmployeeDashboard Page
 *
 * Main employee landing page showing welcome message, quick actions,
 * policy summary with sum assured and rider info, and nominees list.
 */
import {
    Shield,
    Users,
    FileText,
    Calendar,
    IndianRupee,
    Award,
    AlertCircle,
    ChevronRight,
} from 'lucide-react'
import React from 'react'
import { useNavigate } from 'react-router-dom'

import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { overridable } from '@/lib/overridable'
import { SectionLoader } from '@/components/ui/loading'
import { useTranslation } from '@/context/LanguageContext'
import { formatAmount, formatDate } from '@/utils/formatters'

import { useEmployeeProfile } from './hooks/useEmployeeProfile'

// ============================================================================
// Types
// ============================================================================

interface IQuickAction {
    key: string
    label: string
    description: string
    icon: React.ReactNode
    bgColor: string
    darkBgColor: string
    path: string
}

// ============================================================================
// Component
// ============================================================================

export const GTLEmployeeDashboard = overridable('GTLEmployeeDashboard', () => {
    const { t } = useTranslation()
    const navigate = useNavigate()

    const { profile, isLoading, error } = useEmployeeProfile()

    const quickActions: IQuickAction[] = [
        {
            key: 'coverage',
            label: t('gtl.employeePortal.checkCoverage', 'Check Coverage'),
            description: t(
                'gtl.employeePortal.checkCoverageDesc',
                'Sum assured & riders'
            ),
            icon: (
                <Shield className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            ),
            bgColor: 'bg-emerald-50',
            darkBgColor: 'dark:bg-emerald-900/30',
            path: '/product/gtl/employee/coverage',
        },
        {
            key: 'nomination',
            label: t(
                'gtl.employeePortal.manageNomination',
                'Manage Nomination'
            ),
            description: t(
                'gtl.employeePortal.manageNominationDesc',
                'Update your nominees'
            ),
            icon: (
                <Users className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            ),
            bgColor: 'bg-blue-50',
            darkBgColor: 'dark:bg-blue-900/30',
            path: '/product/gtl/employee/nomination',
        },
        {
            key: 'coi',
            label: t('gtl.employeePortal.viewCOI', 'View COI'),
            description: t(
                'gtl.employeePortal.viewCOIDesc',
                'Certificate of Insurance'
            ),
            icon: (
                <Award className="h-5 w-5 text-violet-600 dark:text-violet-400" />
            ),
            bgColor: 'bg-violet-50',
            darkBgColor: 'dark:bg-violet-900/30',
            path: '/product/gtl/employee/coi',
        },
        {
            key: 'claims',
            label: t('gtl.employeePortal.myClaims', 'My Claims'),
            description: t(
                'gtl.employeePortal.myClaimsDesc',
                'Track claim status'
            ),
            icon: (
                <FileText className="h-5 w-5 text-amber-600 dark:text-amber-400" />
            ),
            bgColor: 'bg-amber-50',
            darkBgColor: 'dark:bg-amber-900/30',
            path: '/product/gtl/employee/claims',
        },
    ]

    // ---- Loading ----
    if (isLoading) {
        return (
            <div className="p-6">
                <SectionLoader size="md" padding="lg" />
            </div>
        )
    }

    // ---- Empty state ----
    if (!profile) {
        return (
            <div className="p-6">
                <div className="flex flex-col items-center justify-center py-20">
                    <AlertCircle className="mb-4 h-12 w-12 text-slate-300 dark:text-slate-600" />
                    <h3 className="mb-1 text-lg font-semibold text-slate-700 dark:text-slate-300">
                        {t('gtl.employeePortal.noProfile', 'Profile Not Found')}
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        {t(
                            'gtl.employeePortal.noProfileDesc',
                            'Your employee profile could not be loaded.'
                        )}
                    </p>
                </div>
            </div>
        )
    }

    return (
        <ErrorBoundary label="GTL Employee Dashboard">
            <div className="space-y-5 p-6">
                {error && (
                    <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-700 dark:border-red-800 dark:bg-red-900/20 dark:text-red-400">
                        {error}
                    </div>
                )}

                {/* Welcome Section */}
                <div className="rounded-xl border border-slate-200 bg-gradient-to-r from-indigo-50 to-purple-50 p-5 dark:border-slate-700 dark:from-indigo-900/20 dark:to-purple-900/20">
                    <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                        {t('gtl.employeePortal.welcome', 'Welcome')},{' '}
                        {profile.name.split(' ')[0]}!
                    </h1>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                        {t(
                            'gtl.employeePortal.welcomeSubtitle',
                            'Manage your Group Term Life coverage, nominations, and claims.'
                        )}
                    </p>
                </div>

                {/* Quick Actions */}
                <div>
                    <h2 className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-300">
                        {t('gtl.employeePortal.quickActions', 'Quick Actions')}
                    </h2>
                    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                        {quickActions.map((action) => (
                            <button
                                key={action.key}
                                type="button"
                                onClick={() => navigate(action.path)}
                                className="flex flex-col items-start rounded-xl border border-slate-200 bg-white p-4 text-left shadow-sm transition-all hover:shadow-md hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-slate-600"
                            >
                                <div
                                    className={`flex h-10 w-10 items-center justify-center rounded-lg ${action.bgColor} ${action.darkBgColor}`}
                                >
                                    {action.icon}
                                </div>
                                <p className="mt-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
                                    {action.label}
                                </p>
                                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                                    {action.description}
                                </p>
                            </button>
                        ))}
                    </div>
                </div>

                {/* Policy Summary Card */}
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800">
                    <div className="flex items-center justify-between">
                        <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                            {t(
                                'gtl.employeePortal.policySummary',
                                'Policy Summary'
                            )}
                        </h2>
                        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400">
                            {t('gtl.employeePortal.active', 'Active')}
                        </span>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
                        <div>
                            <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                                <Shield className="h-3.5 w-3.5" />
                                {t('gtl.employeePortal.planName', 'Plan')}
                            </div>
                            <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                                {profile.planName}
                            </p>
                        </div>
                        <div>
                            <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                                <Calendar className="h-3.5 w-3.5" />
                                {t(
                                    'gtl.employeePortal.validTill',
                                    'Valid Till'
                                )}
                            </div>
                            <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                                {formatDate(profile.policyEndDate)}
                            </p>
                        </div>
                        <div>
                            <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                                <IndianRupee className="h-3.5 w-3.5" />
                                {t(
                                    'gtl.employeePortal.sumAssured',
                                    'Sum Assured'
                                )}
                            </div>
                            <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                                {formatAmount(profile.sumAssured)}
                            </p>
                        </div>
                        <div>
                            <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                                <Users className="h-3.5 w-3.5" />
                                {t('gtl.employeePortal.nominees', 'Nominees')}
                            </div>
                            <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                                {profile.nominees.length}{' '}
                                {t(
                                    'gtl.employeePortal.registered',
                                    'registered'
                                )}
                            </p>
                        </div>
                    </div>

                    {/* Nominees list */}
                    {profile.nominees.length > 0 && (
                        <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-700">
                            <p className="mb-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                                {t(
                                    'gtl.employeePortal.nomineesList',
                                    'Registered Nominees'
                                )}
                            </p>
                            <div className="space-y-1.5">
                                {profile.nominees.map((nom, idx) => (
                                    <div
                                        key={`${nom.name}-${nom.relationship}-${idx}`}
                                        className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 dark:bg-slate-700/50"
                                    >
                                        <div className="flex items-center gap-2">
                                            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                                                {nom.name}
                                            </span>
                                            <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-600 dark:text-slate-300">
                                                {nom.relationship}
                                            </span>
                                        </div>
                                        <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                                            {nom.sharePercent}%
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {/* Active Riders */}
                {profile.activeRiders.length > 0 && (
                    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800">
                        <h2 className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-300">
                            {t(
                                'gtl.employeePortal.activeRiders',
                                'Active Riders'
                            )}
                        </h2>
                        <div className="space-y-1.5">
                            {profile.activeRiders.map((rider) => (
                                <div
                                    key={rider.code}
                                    className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 dark:bg-slate-700/50"
                                >
                                    <span className="text-sm text-slate-700 dark:text-slate-300">
                                        {rider.name}
                                    </span>
                                    <div className="flex items-center gap-2">
                                        <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                                            {formatAmount(rider.sumAssured)}
                                        </span>
                                        <ChevronRight className="h-4 w-4 text-slate-400" />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </ErrorBoundary>
    )
})
