/**
 * GTLRenewalDashboard - Main page listing GTL policies approaching renewal
 *
 * Shows summary cards at top, search & filter controls, then tabbed sections
 * for policies grouped by urgency: Due in 30 Days, 60 Days, 90+ Days.
 */
import {
    RefreshCw,
    AlertTriangle,
    Clock,
    CalendarCheck,
    FileText,
    IndianRupee,
    Users,
    Search,
    Shield,
} from 'lucide-react'
import React, { useCallback } from 'react'

import { Button } from '@/components/ui/Button'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { SectionLoader } from '@/components/ui/loading'
import { useTranslation } from '@/context/LanguageContext'
import { formatAmount } from '@/utils/formatters'
import { logger } from '@/utils/logger'
import { toast } from '@/utils/toast'

import { createRenewalQuote } from '../services/gtlRenewalService'

import { RenewalPolicyCard } from './components/RenewalPolicyCard'
import { useRenewalDashboard } from './hooks/useRenewalDashboard'

// ============================================================================
// Tab Configuration
// ============================================================================

const TABS = [
    {
        key: 'urgent' as const,
        labelKey: 'gtl.renewal.due30',
        fallback: 'Due in 30 Days',
        icon: AlertTriangle,
        color: 'text-red-600 dark:text-red-400',
        activeBg: 'bg-red-50 dark:bg-red-900/20',
        activeBorder: 'border-red-500',
    },
    {
        key: 'warning' as const,
        labelKey: 'gtl.renewal.due60',
        fallback: 'Due in 60 Days',
        icon: Clock,
        color: 'text-amber-600 dark:text-amber-400',
        activeBg: 'bg-amber-50 dark:bg-amber-900/20',
        activeBorder: 'border-amber-500',
    },
    {
        key: 'upcoming' as const,
        labelKey: 'gtl.renewal.due90',
        fallback: 'Due in 90+ Days',
        icon: CalendarCheck,
        color: 'text-blue-600 dark:text-blue-400',
        activeBg: 'bg-blue-50 dark:bg-blue-900/20',
        activeBorder: 'border-blue-500',
    },
] as const

const ICR_THRESHOLDS = [
    { value: null, label: 'All ICR' },
    { value: 50, label: 'ICR >= 50%' },
    { value: 80, label: 'ICR >= 80%' },
]

// ============================================================================
// Component
// ============================================================================

export const GTLRenewalDashboard: React.FC = () => {
    const { t } = useTranslation()
    const {
        isLoading,
        buckets,
        summary,
        activeTab,
        setActiveTab,
        filters,
        setSearch,
        setIcrThreshold,
        refresh,
        navigateToComparison,
    } = useRenewalDashboard()

    const handleCreateRenewal = useCallback(
        async (policyId: string) => {
            try {
                const result = await createRenewalQuote(policyId)
                toast.success(
                    t('gtl.renewal.quoteCreated', 'Renewal quote created')
                )
                logger.info(
                    'GTLRenewalDashboard',
                    `Renewal quote created: ${result.quotationgroupid}`
                )
                navigateToComparison(policyId)
            } catch (error) {
                logger.error(
                    'GTLRenewalDashboard',
                    'Failed to create renewal quote',
                    error
                )
                toast.error(
                    t(
                        'gtl.renewal.quoteError',
                        'Failed to create renewal quote'
                    )
                )
            }
        },
        [navigateToComparison, t]
    )

    const activeTabConfig = TABS.find((tab) => tab.key === activeTab) ?? TABS[0]
    const activePolicies = buckets[activeTab]

    return (
        <ErrorBoundary label="GTL Renewal Dashboard">
            <div className="min-h-screen bg-gray-50 dark:bg-slate-900 p-4 sm:p-6 lg:p-8">
                {/* Page Header */}
                <div className="flex items-center justify-between mb-6">
                    <div>
                        <h1 className="text-xl font-bold text-gray-900 dark:text-white">
                            {t(
                                'gtl.renewal.dashboard',
                                'GTL Renewal Dashboard'
                            )}
                        </h1>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                            {t(
                                'gtl.renewal.dashboardDesc',
                                'Group Term Life policies approaching renewal date'
                            )}
                        </p>
                    </div>
                    <Button
                        variant="outline"
                        size="sm"
                        icon={<RefreshCw />}
                        onClick={refresh}
                    >
                        {t('common.refresh', 'Refresh')}
                    </Button>
                </div>

                {/* Summary Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                    <SummaryCard
                        icon={<FileText className="h-5 w-5 text-indigo-500" />}
                        label={t('gtl.renewal.totalPolicies', 'Total Policies')}
                        value={String(summary.totalPolicies)}
                        isLoading={isLoading}
                    />
                    <SummaryCard
                        icon={
                            <AlertTriangle className="h-5 w-5 text-red-500" />
                        }
                        label={t('gtl.renewal.dueThisMonth', 'Due This Month')}
                        value={String(summary.dueThisMonth)}
                        isLoading={isLoading}
                        highlight
                    />
                    <SummaryCard
                        icon={
                            <IndianRupee className="h-5 w-5 text-emerald-500" />
                        }
                        label={t(
                            'gtl.renewal.premiumAtRisk',
                            'Premium at Risk'
                        )}
                        value={formatAmount(summary.totalPremiumAtRisk)}
                        isLoading={isLoading}
                    />
                    <SummaryCard
                        icon={<Users className="h-5 w-5 text-blue-500" />}
                        label={t('gtl.renewal.livesAtRisk', 'Lives at Risk')}
                        value={summary.totalLivesAtRisk.toLocaleString()}
                        isLoading={isLoading}
                    />
                </div>

                {/* Search & Filter Controls */}
                <div className="flex flex-col sm:flex-row gap-3 mb-6">
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <input
                            type="text"
                            value={filters.search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder={t(
                                'gtl.renewal.searchPlaceholder',
                                'Search by company, policy number...'
                            )}
                            className="w-full pl-9 pr-4 py-2 text-sm bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 dark:text-white"
                        />
                    </div>
                    <div className="flex items-center gap-2">
                        <Shield className="h-4 w-4 text-gray-400" />
                        <select
                            value={filters.icrThreshold ?? ''}
                            onChange={(e) =>
                                setIcrThreshold(
                                    e.target.value
                                        ? Number(e.target.value)
                                        : null
                                )
                            }
                            className="text-sm bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-600 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 dark:text-white"
                        >
                            {ICR_THRESHOLDS.map((opt) => (
                                <option
                                    key={String(opt.value)}
                                    value={opt.value ?? ''}
                                >
                                    {opt.label}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                {/* Tabs */}
                <div className="flex gap-1 mb-6 bg-white dark:bg-slate-800 rounded-lg p-1 border border-gray-200 dark:border-slate-700">
                    {TABS.map((tab) => {
                        const Icon = tab.icon
                        const count = buckets[tab.key].length
                        const isActive = activeTab === tab.key
                        return (
                            <button
                                key={tab.key}
                                type="button"
                                onClick={() => setActiveTab(tab.key)}
                                className={`flex-1 flex items-center justify-center gap-2 px-3 py-2.5 text-sm font-medium rounded-md transition-colors ${
                                    isActive
                                        ? `${tab.activeBg} ${tab.color} border-b-2 ${tab.activeBorder}`
                                        : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-slate-700'
                                }`}
                            >
                                <Icon className="h-4 w-4" />
                                <span>{t(tab.labelKey, tab.fallback)}</span>
                                <span
                                    className={`ml-1 px-1.5 py-0.5 rounded-full text-xs font-semibold ${
                                        isActive
                                            ? `${tab.activeBg} ${tab.color}`
                                            : 'bg-gray-100 dark:bg-slate-700 text-gray-500 dark:text-gray-400'
                                    }`}
                                >
                                    {count}
                                </span>
                            </button>
                        )
                    })}
                </div>

                {/* Policy Grid */}
                {isLoading ? (
                    <SectionLoader />
                ) : activePolicies.length === 0 ? (
                    <div className="text-center py-12">
                        <activeTabConfig.icon
                            className={`h-12 w-12 mx-auto mb-3 ${activeTabConfig.color} opacity-40`}
                        />
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                            {t(
                                'gtl.renewal.noPolicies',
                                'No policies in this category'
                            )}
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {activePolicies.map((policy) => (
                            <RenewalPolicyCard
                                key={policy.policyId}
                                policy={policy}
                                onViewComparison={navigateToComparison}
                                onCreateRenewal={handleCreateRenewal}
                            />
                        ))}
                    </div>
                )}
            </div>
        </ErrorBoundary>
    )
}

// ============================================================================
// Sub-components
// ============================================================================

interface ISummaryCardProps {
    icon: React.ReactNode
    label: string
    value: string
    isLoading: boolean
    highlight?: boolean
}

const SummaryCard: React.FC<ISummaryCardProps> = ({
    icon,
    label,
    value,
    isLoading,
    highlight = false,
}) => (
    <div
        className={`bg-white dark:bg-slate-800 rounded-lg border p-4 ${
            highlight
                ? 'border-red-200 dark:border-red-800'
                : 'border-gray-200 dark:border-slate-700'
        }`}
    >
        <div className="flex items-center gap-3">
            <div className="p-2 bg-gray-50 dark:bg-slate-900/50 rounded-lg">
                {icon}
            </div>
            <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                    {label}
                </p>
                {isLoading ? (
                    <div className="h-6 w-20 bg-gray-200 dark:bg-slate-700 rounded animate-pulse mt-1" />
                ) : (
                    <p
                        className={`text-lg font-bold ${
                            highlight
                                ? 'text-red-600 dark:text-red-400'
                                : 'text-gray-900 dark:text-white'
                        }`}
                    >
                        {value}
                    </p>
                )}
            </div>
        </div>
    </div>
)
