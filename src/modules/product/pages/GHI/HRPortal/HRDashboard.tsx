import React from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
    Users,
    UserCheck,
    IndianRupee,
    FileText,
    UserPlus,
    BarChart3,
    Download,
    AlertCircle,
    Shield,
    Calendar,
} from 'lucide-react'

import { useTranslation } from '@/context/LanguageContext'
import { SectionLoader } from '@/components/ui/loading'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { formatAmount, formatDate } from '@/utils/formatters'
import { toast } from '@/utils/toast'

import { useHRDashboard } from './hooks/useHRDashboard'
import { HRStatCards } from './components/HRStatCards'
import { HREndorsementList } from './components/HREndorsementList'
import type { IStatCard } from './components/HRStatCards'

// ============================================================================
// Types
// ============================================================================

interface IQuickAction {
    key: string
    label: string
    icon: React.ReactNode
    color: string
    bgColor: string
    darkBgColor: string
    path?: string
    onClick?: () => void
}

// ============================================================================
// Component
// ============================================================================

const HRDashboardContent: React.FC = () => {
    const { t } = useTranslation()
    const { groupId } = useParams<{ groupId: string }>()
    const navigate = useNavigate()

    const { stats, recentEndorsements, isLoading, error } =
        useHRDashboard(groupId)

    // ---- Stat cards ----
    const statCards: IStatCard[] = [
        {
            key: 'totalLives',
            label: t('ghi.hrPortal.totalLives', 'Total Lives'),
            value: stats ? String(stats.totalLives) : '--',
            icon: (
                <Users className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            ),
            bgColor: 'bg-blue-50',
            darkBgColor: 'dark:bg-blue-900/30',
        },
        {
            key: 'activeMembers',
            label: t('ghi.hrPortal.activeMembers', 'Active Members'),
            value: stats ? String(stats.activeMembers) : '--',
            icon: (
                <UserCheck className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            ),
            bgColor: 'bg-emerald-50',
            darkBgColor: 'dark:bg-emerald-900/30',
        },
        {
            key: 'premiumAmount',
            label: t('ghi.hrPortal.premiumAmount', 'Premium Amount'),
            value: stats ? formatAmount(stats.premiumAmount) : '--',
            icon: (
                <IndianRupee className="h-5 w-5 text-violet-600 dark:text-violet-400" />
            ),
            bgColor: 'bg-violet-50',
            darkBgColor: 'dark:bg-violet-900/30',
        },
        {
            key: 'claimsFiled',
            label: t('ghi.hrPortal.claimsFiled', 'Claims Filed'),
            value: stats ? String(stats.claimsFiled) : '--',
            icon: (
                <FileText className="h-5 w-5 text-amber-600 dark:text-amber-400" />
            ),
            bgColor: 'bg-amber-50',
            darkBgColor: 'dark:bg-amber-900/30',
        },
    ]

    // ---- Quick actions ----
    const quickActions: IQuickAction[] = [
        {
            key: 'members',
            label: t('ghi.hrPortal.viewMembers', 'View Members'),
            icon: (
                <Users className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            ),
            color: 'text-blue-600',
            bgColor: 'bg-blue-50',
            darkBgColor: 'dark:bg-blue-900/30',
            path: '/product/ghi/hr/members',
        },
        {
            key: 'endorsement',
            label: t('ghi.hrPortal.submitEndorsement', 'Submit Endorsement'),
            icon: (
                <UserPlus className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            ),
            color: 'text-emerald-600',
            bgColor: 'bg-emerald-50',
            darkBgColor: 'dark:bg-emerald-900/30',
            path: `/product/ghi/endorsements/${groupId}`,
        },
        {
            key: 'analytics',
            label: t('ghi.hrPortal.viewAnalytics', 'View Analytics'),
            icon: (
                <BarChart3 className="h-5 w-5 text-violet-600 dark:text-violet-400" />
            ),
            color: 'text-violet-600',
            bgColor: 'bg-violet-50',
            darkBgColor: 'dark:bg-violet-900/30',
            path: `/product/ghi/hr/analytics/${groupId}`,
        },
        {
            key: 'reports',
            label: t('ghi.hrPortal.downloadReports', 'Download Reports'),
            icon: (
                <Download className="h-5 w-5 text-amber-600 dark:text-amber-400" />
            ),
            color: 'text-amber-600',
            bgColor: 'bg-amber-50',
            darkBgColor: 'dark:bg-amber-900/30',
            onClick: () =>
                toast.info(
                    t(
                        'ghi.hrPortal.reportsComingSoon',
                        'Reports download will be available soon.'
                    )
                ),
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
    if (!stats) {
        return (
            <div className="p-6">
                <div className="flex flex-col items-center justify-center py-20">
                    <AlertCircle className="mb-4 h-12 w-12 text-slate-300 dark:text-slate-600" />
                    <h3 className="mb-1 text-lg font-semibold text-slate-700 dark:text-slate-300">
                        {t(
                            'ghi.hrPortal.noDashboard',
                            'Dashboard Not Available'
                        )}
                    </h3>
                </div>
            </div>
        )
    }

    return (
        <div className="space-y-5 p-6">
            {error && (
                <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 text-red-700 dark:text-red-400">
                    {error}
                </div>
            )}

            {/* ---- Header ---- */}
            <div>
                <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                    {t('ghi.hrPortal.title', 'HR Dashboard')}
                </h1>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    {stats.companyName} | {stats.policyNumber}
                </p>
            </div>

            {/* ---- Stats Cards ---- */}
            <HRStatCards statCards={statCards} />

            {/* ---- Quick Actions ---- */}
            <div>
                <h2 className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-300">
                    {t('ghi.hrPortal.quickActions', 'Quick Actions')}
                </h2>
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                    {quickActions.map((action) => (
                        <button
                            key={action.key}
                            type="button"
                            onClick={() =>
                                action.onClick
                                    ? action.onClick()
                                    : action.path && navigate(action.path)
                            }
                            className={
                                'flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 text-left ' +
                                'shadow-sm transition-all hover:shadow-md hover:border-slate-300 ' +
                                'dark:border-slate-700 dark:bg-slate-800 dark:hover:border-slate-600'
                            }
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

            {/* ---- Recent Endorsements + Policy Info ---- */}
            <div className="grid gap-5 lg:grid-cols-2">
                {/* Endorsements */}
                <HREndorsementList endorsements={recentEndorsements} />

                {/* Policy Info */}
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800">
                    <h3 className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-300">
                        {t('ghi.hrPortal.policyInfo', 'Policy Information')}
                    </h3>
                    <div className="space-y-3">
                        <div className="flex items-center gap-3">
                            <Shield className="h-4 w-4 text-slate-400" />
                            <div>
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                    {t('ghi.hrPortal.planName', 'Plan')}
                                </p>
                                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                                    {stats.planName}
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center gap-3">
                            <Calendar className="h-4 w-4 text-slate-400" />
                            <div>
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                    {t(
                                        'ghi.hrPortal.policyPeriod',
                                        'Policy Period'
                                    )}
                                </p>
                                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                                    {formatDate(stats.policyStartDate)} -{' '}
                                    {formatDate(stats.policyEndDate)}
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center gap-3">
                            <Shield className="h-4 w-4 text-slate-400" />
                            <div>
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                    {t('ghi.hrPortal.insurer', 'Insurer')}
                                </p>
                                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                                    {stats.insurerName}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}

export const HRDashboard: React.FC = () => (
    <ErrorBoundary label="HR Dashboard">
        <HRDashboardContent />
    </ErrorBoundary>
)
