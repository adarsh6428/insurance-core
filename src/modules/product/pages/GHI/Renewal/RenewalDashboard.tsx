/**
 * RenewalDashboard - Main page listing GHI policies approaching renewal
 *
 * Shows summary cards at top, then tabbed sections for policies grouped
 * by urgency: Due in 30 Days (urgent), 60 Days (warning), 90+ Days (upcoming).
 */
import React, { useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from '@/context/LanguageContext'
import {
    RefreshCw,
    AlertTriangle,
    Clock,
    CalendarCheck,
    FileText,
    IndianRupee,
    Users,
} from 'lucide-react'
import { SectionLoader } from '@/components/ui/loading'
import { formatAmount } from '@/utils/formatters'
import { toast } from '@/utils/toast'
import { logger } from '@/utils/logger'
import { createRenewalQuote } from '../services/ghiRenewalService'
import { useRenewalDashboard } from './hooks/useRenewalDashboard'
import { RenewalPolicyCard } from './components/RenewalPolicyCard'

// ============================================================================
// Tab Configuration
// ============================================================================

const TABS = [
    {
        key: 'urgent' as const,
        labelKey: 'ghi.renewal.due30',
        fallback: 'Due in 30 Days',
        icon: AlertTriangle,
        color: 'text-red-600 dark:text-red-400',
        activeBg: 'bg-red-50 dark:bg-red-900/20',
        activeBorder: 'border-red-500',
    },
    {
        key: 'warning' as const,
        labelKey: 'ghi.renewal.due60',
        fallback: 'Due in 60 Days',
        icon: Clock,
        color: 'text-amber-600 dark:text-amber-400',
        activeBg: 'bg-amber-50 dark:bg-amber-900/20',
        activeBorder: 'border-amber-500',
    },
    {
        key: 'upcoming' as const,
        labelKey: 'ghi.renewal.due90',
        fallback: 'Due in 90+ Days',
        icon: CalendarCheck,
        color: 'text-blue-600 dark:text-blue-400',
        activeBg: 'bg-blue-50 dark:bg-blue-900/20',
        activeBorder: 'border-blue-500',
    },
] as const

// ============================================================================
// Component
// ============================================================================

export const RenewalDashboard: React.FC = () => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const { isLoading, buckets, summary, activeTab, setActiveTab, refresh } =
        useRenewalDashboard()

    const handleCreateRenewal = useCallback(
        async (policyId: string) => {
            try {
                const result = await createRenewalQuote(policyId)
                toast.success(
                    t('ghi.renewal.quoteCreated', 'Renewal quote created')
                )
                logger.info(
                    'RenewalDashboard',
                    `Renewal quote created: ${result.quotationgroupid}`
                )
                navigate(`/product/ghi/renewal/${policyId}/compare`)
            } catch (error) {
                logger.error(
                    'RenewalDashboard',
                    'Failed to create renewal quote',
                    error
                )
                toast.error(
                    t(
                        'ghi.renewal.quoteError',
                        'Failed to create renewal quote'
                    )
                )
            }
        },
        [navigate, t]
    )

    const activeTabConfig = TABS.find((tab) => tab.key === activeTab) ?? TABS[0]
    const activePolicies = buckets[activeTab]

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-slate-900 p-4 sm:p-6 lg:p-8">
            {/* Page Header */}
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h1 className="text-xl font-bold text-gray-900 dark:text-white">
                        {t('ghi.renewal.dashboard', 'Renewal Dashboard')}
                    </h1>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                        {t(
                            'ghi.renewal.dashboardDesc',
                            'GHI policies approaching renewal date'
                        )}
                    </p>
                </div>
                <button
                    type="button"
                    onClick={refresh}
                    className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-600 rounded-lg hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors"
                >
                    <RefreshCw className="h-4 w-4" />
                    {t('common.refresh', 'Refresh')}
                </button>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <SummaryCard
                    icon={<FileText className="h-5 w-5 text-indigo-500" />}
                    label={t('ghi.renewal.totalPolicies', 'Total Policies')}
                    value={String(summary.totalPolicies)}
                    isLoading={isLoading}
                />
                <SummaryCard
                    icon={<Users className="h-5 w-5 text-red-500" />}
                    label={t('ghi.renewal.dueThisMonth', 'Due This Month')}
                    value={String(summary.dueThisMonth)}
                    isLoading={isLoading}
                    highlight
                />
                <SummaryCard
                    icon={<IndianRupee className="h-5 w-5 text-emerald-500" />}
                    label={t(
                        'ghi.renewal.premiumAtRisk',
                        'Total Premium at Risk'
                    )}
                    value={formatAmount(summary.totalPremiumAtRisk)}
                    isLoading={isLoading}
                />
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
                            'ghi.renewal.noPolicies',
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
                            onCreateRenewal={handleCreateRenewal}
                        />
                    ))}
                </div>
            )}
        </div>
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
