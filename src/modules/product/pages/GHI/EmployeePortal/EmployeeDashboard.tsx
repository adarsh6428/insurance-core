/**
 * EmployeeDashboard Page
 *
 * Main employee landing page showing welcome message, quick actions,
 * policy summary, and recent claims summary.
 */
import React from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
    CreditCard,
    Shield,
    Building2,
    FileText,
    Calendar,
    IndianRupee,
    Users,
    AlertCircle,
    ChevronRight,
} from 'lucide-react'

import { useTranslation } from '@/context/LanguageContext'
import { SectionLoader } from '@/components/ui/loading'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { formatAmount, formatDate } from '@/utils/formatters'
import {
    EMPLOYEE_COVERAGE_STATUS_COLORS,
    EMPLOYEE_COVERAGE_STATUS_LABELS,
} from '../types/ghiEmployeePortal.types'

import { useEmployeeProfile } from './hooks/useEmployeeProfile'

// ============================================================================
// Types
// ============================================================================

interface IQuickAction {
    key: string
    label: string
    description: string
    icon: React.ReactNode
    color: string
    bgColor: string
    darkBgColor: string
    path: string
}

// ============================================================================
// Component
// ============================================================================

const EmployeeDashboardContent: React.FC = () => {
    const { t } = useTranslation()
    const { groupId } = useParams<{ groupId: string }>()
    const navigate = useNavigate()

    const { profile, isLoading, error } = useEmployeeProfile(groupId)

    // ---- Quick actions ----
    const quickActions: IQuickAction[] = [
        {
            key: 'healthCard',
            label: t('ghi.employeePortal.viewHealthCard', 'View Health Card'),
            description: t(
                'ghi.employeePortal.viewHealthCardDesc',
                'Digital insurance card'
            ),
            icon: (
                <CreditCard className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            ),
            color: 'text-blue-600',
            bgColor: 'bg-blue-50',
            darkBgColor: 'dark:bg-blue-900/30',
            path: '/product/ghi/employee/health-card',
        },
        {
            key: 'coverage',
            label: t('ghi.employeePortal.checkCoverage', 'Check Coverage'),
            description: t(
                'ghi.employeePortal.checkCoverageDesc',
                'Benefits & limits'
            ),
            icon: (
                <Shield className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            ),
            color: 'text-emerald-600',
            bgColor: 'bg-emerald-50',
            darkBgColor: 'dark:bg-emerald-900/30',
            path: '/product/ghi/employee/coverage',
        },
        {
            key: 'hospitals',
            label: t('ghi.employeePortal.findHospital', 'Find Hospital'),
            description: t(
                'ghi.employeePortal.findHospitalDesc',
                'Network hospitals'
            ),
            icon: (
                <Building2 className="h-5 w-5 text-violet-600 dark:text-violet-400" />
            ),
            color: 'text-violet-600',
            bgColor: 'bg-violet-50',
            darkBgColor: 'dark:bg-violet-900/30',
            path: '/product/ghi/employee/hospitals',
        },
        {
            key: 'documents',
            label: t('ghi.employeePortal.myDocuments', 'My Documents'),
            description: t(
                'ghi.employeePortal.myDocumentsDesc',
                'Policy documents'
            ),
            icon: (
                <FileText className="h-5 w-5 text-amber-600 dark:text-amber-400" />
            ),
            color: 'text-amber-600',
            bgColor: 'bg-amber-50',
            darkBgColor: 'dark:bg-amber-900/30',
            path: '/product/ghi/employee/documents',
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
                        {t('ghi.employeePortal.noProfile', 'Profile Not Found')}
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        {t(
                            'ghi.employeePortal.noProfileDesc',
                            'Your employee profile could not be loaded.'
                        )}
                    </p>
                </div>
            </div>
        )
    }

    const statusColors =
        EMPLOYEE_COVERAGE_STATUS_COLORS[profile.coverageStatus] ||
        EMPLOYEE_COVERAGE_STATUS_COLORS.ACTIVE

    return (
        <div className="space-y-5 p-6">
            {error && (
                <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 text-red-700 dark:text-red-400">
                    {error}
                </div>
            )}

            {/* ---- Welcome Section ---- */}
            <div className="rounded-xl border border-slate-200 bg-gradient-to-r from-blue-50 to-indigo-50 p-5 dark:border-slate-700 dark:from-blue-900/20 dark:to-indigo-900/20">
                <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                    {t('ghi.employeePortal.welcome', 'Welcome')},{' '}
                    {profile.name.split(' ')[0]}!
                </h1>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                    {t(
                        'ghi.employeePortal.welcomeSubtitle',
                        'Manage your health insurance, view coverage details, and access important documents.'
                    )}
                </p>
            </div>

            {/* ---- Quick Actions Grid ---- */}
            <div>
                <h2 className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-300">
                    {t('ghi.employeePortal.quickActions', 'Quick Actions')}
                </h2>
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                    {quickActions.map((action) => (
                        <button
                            key={action.key}
                            type="button"
                            onClick={() => navigate(action.path)}
                            className={
                                'flex flex-col items-start rounded-xl border border-slate-200 bg-white p-4 ' +
                                'text-left shadow-sm transition-all hover:shadow-md hover:border-slate-300 ' +
                                'dark:border-slate-700 dark:bg-slate-800 dark:hover:border-slate-600'
                            }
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

            {/* ---- Policy Summary Card ---- */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800">
                <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                        {t(
                            'ghi.employeePortal.policySummary',
                            'Policy Summary'
                        )}
                    </h2>
                    <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusColors.bg} ${statusColors.text} ${statusColors.darkBg} ${statusColors.darkText}`}
                    >
                        {
                            EMPLOYEE_COVERAGE_STATUS_LABELS[
                                profile.coverageStatus
                            ]
                        }
                    </span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
                    <div>
                        <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                            <Shield className="h-3.5 w-3.5" />
                            {t('ghi.employeePortal.planName', 'Plan')}
                        </div>
                        <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {profile.planName}
                        </p>
                    </div>
                    <div>
                        <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                            <Calendar className="h-3.5 w-3.5" />
                            {t('ghi.employeePortal.validTill', 'Valid Till')}
                        </div>
                        <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {formatDate(profile.policyEndDate)}
                        </p>
                    </div>
                    <div>
                        <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                            <IndianRupee className="h-3.5 w-3.5" />
                            {t('ghi.employeePortal.sumInsured', 'Sum Insured')}
                        </div>
                        <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {formatAmount(profile.sumInsured)}
                        </p>
                    </div>
                    <div>
                        <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                            <Users className="h-3.5 w-3.5" />
                            {t('ghi.employeePortal.dependents', 'Dependents')}
                        </div>
                        <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {profile.dependents.length}{' '}
                            {t('ghi.employeePortal.covered', 'covered')}
                        </p>
                    </div>
                </div>

                {/* Dependents list */}
                {profile.dependents.length > 0 && (
                    <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-700">
                        <p className="mb-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                            {t(
                                'ghi.employeePortal.coveredMembers',
                                'Covered Members'
                            )}
                        </p>
                        <div className="space-y-1.5">
                            {profile.dependents.map((dep) => (
                                <div
                                    key={dep.memberId}
                                    className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 dark:bg-slate-700/50"
                                >
                                    <div className="flex items-center gap-2">
                                        <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                                            {dep.name}
                                        </span>
                                        <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-600 dark:text-slate-300">
                                            {dep.relationship}
                                        </span>
                                    </div>
                                    <ChevronRight className="h-4 w-4 text-slate-400" />
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}

export const EmployeeDashboard: React.FC = () => (
    <ErrorBoundary label="Employee Dashboard">
        <EmployeeDashboardContent />
    </ErrorBoundary>
)
