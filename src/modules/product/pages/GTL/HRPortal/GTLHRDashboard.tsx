/**
 * GTLHRDashboard Page
 *
 * HR dashboard with stat cards, quick actions, policy info,
 * and recent endorsements.
 */
import {
    Users,
    UserCheck,
    IndianRupee,
    FileText,
    UserPlus,
    Download,
    BarChart3,
    Calendar,
    Shield,
    Building2,
} from 'lucide-react'
import React from 'react'
import { useNavigate } from 'react-router-dom'

import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { overridable } from '@/lib/overridable'
import { SectionLoader } from '@/components/ui/loading'
import { useTranslation } from '@/context/LanguageContext'
import { formatAmount, formatDate } from '@/utils/formatters'
import { toast } from '@/utils/toast'

import { HREndorsementList } from './components/HREndorsementList'
import { HRStatCards } from './components/HRStatCards'
import { useHRDashboard } from './hooks/useHRDashboard'

// ============================================================================
// Component
// ============================================================================

export const GTLHRDashboard = overridable('GTLHRDashboard', () => {
    const { t } = useTranslation()
    const navigate = useNavigate()

    const { stats, recentEndorsements, isLoading, error } = useHRDashboard()

    // ---- Loading ----
    if (isLoading) {
        return (
            <div className="p-6">
                <SectionLoader size="md" padding="lg" />
            </div>
        )
    }

    const statCards = [
        {
            key: 'totalLives',
            label: t('gtl.hrPortal.totalLives', 'Total Lives'),
            value: stats ? String(stats.totalLives) : '--',
            icon: (
                <Users className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            ),
            bgColor: 'bg-blue-50',
            darkBgColor: 'dark:bg-blue-900/30',
        },
        {
            key: 'activeMembers',
            label: t('gtl.hrPortal.activeMembers', 'Active Members'),
            value: stats ? String(stats.activeMembers) : '--',
            icon: (
                <UserCheck className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            ),
            bgColor: 'bg-emerald-50',
            darkBgColor: 'dark:bg-emerald-900/30',
        },
        {
            key: 'totalSA',
            label: t('gtl.hrPortal.totalSA', 'Total Sum Assured'),
            value: stats ? formatAmount(stats.totalSumAssured) : '--',
            icon: (
                <IndianRupee className="h-5 w-5 text-violet-600 dark:text-violet-400" />
            ),
            bgColor: 'bg-violet-50',
            darkBgColor: 'dark:bg-violet-900/30',
        },
        {
            key: 'deathClaims',
            label: t('gtl.hrPortal.deathClaims', 'Death Claims'),
            value: stats ? String(stats.deathClaims) : '--',
            icon: (
                <FileText className="h-5 w-5 text-amber-600 dark:text-amber-400" />
            ),
            bgColor: 'bg-amber-50',
            darkBgColor: 'dark:bg-amber-900/30',
        },
    ]

    const quickActions = [
        {
            key: 'viewPolicy',
            label: t('gtl.hrPortal.viewPolicy', 'View Policy'),
            icon: (
                <Shield className="h-5 w-5 text-primary-600 dark:text-primary-400" />
            ),
            bgColor: 'bg-primary-50',
            darkBgColor: 'dark:bg-primary-900/30',
            onClick: () => navigate('/product/gtl/policy/POL001/detail'),
        },
        {
            key: 'members',
            label: t('gtl.hrPortal.viewMembers', 'View Members'),
            icon: (
                <Users className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            ),
            bgColor: 'bg-blue-50',
            darkBgColor: 'dark:bg-blue-900/30',
            onClick: () => navigate('/product/gtl/hr/members'),
        },
        {
            key: 'endorsement',
            label: t('gtl.hrPortal.submitEndorsement', 'Submit Endorsement'),
            icon: (
                <UserPlus className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            ),
            bgColor: 'bg-emerald-50',
            darkBgColor: 'dark:bg-emerald-900/30',
            onClick: () => navigate('/product/gtl/endorsements'),
        },
        {
            key: 'analytics',
            label: t('gtl.hrPortal.viewAnalytics', 'View Analytics'),
            icon: (
                <BarChart3 className="h-5 w-5 text-violet-600 dark:text-violet-400" />
            ),
            bgColor: 'bg-violet-50',
            darkBgColor: 'dark:bg-violet-900/30',
            onClick: () => navigate('/product/gtl/hr/analytics'),
        },
        {
            key: 'reports',
            label: t('gtl.hrPortal.downloadReports', 'Download Reports'),
            icon: (
                <Download className="h-5 w-5 text-amber-600 dark:text-amber-400" />
            ),
            bgColor: 'bg-amber-50',
            darkBgColor: 'dark:bg-amber-900/30',
            onClick: () =>
                toast.info(
                    t(
                        'gtl.hrPortal.reportsComingSoon',
                        'Reports download will be available soon.'
                    )
                ),
        },
    ]

    return (
        <ErrorBoundary label="GTL HR Dashboard">
            <div className="space-y-5 p-6">
                {error && (
                    <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-700 dark:border-red-800 dark:bg-red-900/20 dark:text-red-400">
                        {error}
                    </div>
                )}

                {/* Header */}
                <div>
                    <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                        {t('gtl.hrPortal.title', 'GTL HR Dashboard')}
                    </h1>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        {t(
                            'gtl.hrPortal.subtitle',
                            'Group Term Life insurance management'
                        )}
                    </p>
                </div>

                {/* Stat Cards */}
                <HRStatCards cards={statCards} />

                {/* Quick Actions */}
                <div>
                    <h2 className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-300">
                        {t('gtl.hrPortal.quickActions', 'Quick Actions')}
                    </h2>
                    <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
                        {quickActions.map((action) => (
                            <button
                                key={action.key}
                                type="button"
                                onClick={action.onClick}
                                className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 text-left shadow-sm transition-all hover:shadow-md hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-slate-600"
                            >
                                <div
                                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${action.bgColor} ${action.darkBgColor}`}
                                >
                                    {action.icon}
                                </div>
                                <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                                    {action.label}
                                </p>
                            </button>
                        ))}
                    </div>
                </div>

                {/* Policy Information */}
                {stats && (
                    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800">
                        <h3 className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-300">
                            {t('gtl.hrPortal.policyInfo', 'Policy Information')}
                        </h3>
                        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                            <div>
                                <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                                    <Shield className="h-3.5 w-3.5" />
                                    {t(
                                        'gtl.hrPortal.policyNumber',
                                        'Policy Number'
                                    )}
                                </div>
                                <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                                    {stats.policyNumber}
                                </p>
                            </div>
                            <div>
                                <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                                    <Shield className="h-3.5 w-3.5" />
                                    {t('gtl.hrPortal.planName', 'Plan')}
                                </div>
                                <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                                    {stats.planName}
                                </p>
                            </div>
                            <div>
                                <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                                    <Calendar className="h-3.5 w-3.5" />
                                    {t(
                                        'gtl.hrPortal.policyPeriod',
                                        'Policy Period'
                                    )}
                                </div>
                                <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                                    {formatDate(stats.policyStartDate)} -{' '}
                                    {formatDate(stats.policyEndDate)}
                                </p>
                            </div>
                            <div>
                                <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                                    <Building2 className="h-3.5 w-3.5" />
                                    {t('gtl.hrPortal.insurer', 'Insurer')}
                                </div>
                                <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                                    {stats.insurerName}
                                </p>
                            </div>
                            <div>
                                <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                                    <IndianRupee className="h-3.5 w-3.5" />
                                    {t(
                                        'gtl.hrPortal.annualPremium',
                                        'Annual Premium'
                                    )}
                                </div>
                                <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                                    {formatAmount(stats.annualPremium)}
                                </p>
                            </div>
                            <div>
                                <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                                    <IndianRupee className="h-3.5 w-3.5" />
                                    {t(
                                        'gtl.hrPortal.ratePerMille',
                                        'Rate per Mille'
                                    )}
                                </div>
                                <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                                    {stats.premiumPerMille}
                                </p>
                            </div>
                        </div>
                    </div>
                )}

                {/* Recent Endorsements */}
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800">
                    <h3 className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-300">
                        {t(
                            'gtl.hrPortal.recentEndorsements',
                            'Recent Endorsements'
                        )}
                    </h3>
                    <HREndorsementList endorsements={recentEndorsements} />
                </div>
            </div>
        </ErrorBoundary>
    )
})
