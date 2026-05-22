/**
 * BrokerDashboard Page
 *
 * Portfolio overview for broker role: summary cards, client list with
 * search/filter, and quick actions (New Quote, View Pipeline, Commissions).
 */
import React from 'react'
import { useNavigate } from 'react-router-dom'
import {
    Users,
    Shield,
    IndianRupee,
    Calendar,
    Plus,
    GitBranch,
    Wallet,
    Search,
    AlertCircle,
} from 'lucide-react'

import { useTranslation } from '@/context/LanguageContext'
import { SectionLoader } from '@/components/ui/loading'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { formatAmount } from '@/utils/formatters'

import { useBrokerDashboard } from './hooks/useBrokerDashboard'
import { BrokerClientCard } from './components/BrokerClientCard'
import { RenewalAlertList } from './components/RenewalAlertList'

// ============================================================================
// Types
// ============================================================================

interface IStatCard {
    key: string
    label: string
    value: string
    icon: React.ReactNode
    bgColor: string
    darkBgColor: string
}

interface IQuickAction {
    key: string
    label: string
    icon: React.ReactNode
    bgColor: string
    darkBgColor: string
    onClick: () => void
}

// ============================================================================
// Status filter options
// ============================================================================

const STATUS_OPTION_KEYS = [
    { value: '', labelKey: 'ghi.brokerPortal.filterAll', labelFallback: 'All' },
    {
        value: 'ACTIVE',
        labelKey: 'ghi.brokerPortal.statusActive',
        labelFallback: 'Active',
    },
    {
        value: 'IN_RENEWAL',
        labelKey: 'ghi.brokerPortal.statusInRenewal',
        labelFallback: 'In Renewal',
    },
    {
        value: 'PENDING',
        labelKey: 'ghi.brokerPortal.statusPending',
        labelFallback: 'Pending',
    },
    {
        value: 'EXPIRED',
        labelKey: 'ghi.brokerPortal.statusExpired',
        labelFallback: 'Expired',
    },
]

// ============================================================================
// Component
// ============================================================================

const BrokerDashboardContent: React.FC = () => {
    const { t } = useTranslation()
    const navigate = useNavigate()

    const {
        clients,
        filteredClients,
        stats,
        searchTerm,
        statusFilter,
        isLoading,
        error,
        setSearchTerm,
        setStatusFilter,
    } = useBrokerDashboard()

    // ---- Stat cards ----
    const statCards: IStatCard[] = [
        {
            key: 'totalClients',
            label: t('ghi.brokerPortal.totalClients', 'Total Clients'),
            value: stats ? String(stats.totalClients) : '--',
            icon: (
                <Users className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            ),
            bgColor: 'bg-blue-50',
            darkBgColor: 'dark:bg-blue-900/30',
        },
        {
            key: 'activePolicies',
            label: t('ghi.brokerPortal.activePolicies', 'Active Policies'),
            value: stats ? String(stats.activePolicies) : '--',
            icon: (
                <Shield className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            ),
            bgColor: 'bg-emerald-50',
            darkBgColor: 'dark:bg-emerald-900/30',
        },
        {
            key: 'totalPremium',
            label: t('ghi.brokerPortal.totalPremium', 'Total Premium'),
            value: stats ? formatAmount(stats.totalPremium) : '--',
            icon: (
                <IndianRupee className="h-5 w-5 text-violet-600 dark:text-violet-400" />
            ),
            bgColor: 'bg-violet-50',
            darkBgColor: 'dark:bg-violet-900/30',
        },
        {
            key: 'upcomingRenewals',
            label: t('ghi.brokerPortal.upcomingRenewals', 'Upcoming Renewals'),
            value: stats ? String(stats.upcomingRenewals) : '--',
            icon: (
                <Calendar className="h-5 w-5 text-amber-600 dark:text-amber-400" />
            ),
            bgColor: 'bg-amber-50',
            darkBgColor: 'dark:bg-amber-900/30',
        },
    ]

    // ---- Quick actions ----
    const quickActions: IQuickAction[] = [
        {
            key: 'newQuote',
            label: t('ghi.brokerPortal.newQuote', 'New Quote'),
            icon: <Plus className="h-5 w-5 text-blue-600 dark:text-blue-400" />,
            bgColor: 'bg-blue-50',
            darkBgColor: 'dark:bg-blue-900/30',
            onClick: () => navigate('/product/ghi/workspace'),
        },
        {
            key: 'pipeline',
            label: t('ghi.brokerPortal.viewPipeline', 'View Pipeline'),
            icon: (
                <GitBranch className="h-5 w-5 text-violet-600 dark:text-violet-400" />
            ),
            bgColor: 'bg-violet-50',
            darkBgColor: 'dark:bg-violet-900/30',
            onClick: () => navigate('/product/ghi/broker/pipeline'),
        },
        {
            key: 'commissions',
            label: t('ghi.brokerPortal.commissions', 'Commissions'),
            icon: (
                <Wallet className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            ),
            bgColor: 'bg-emerald-50',
            darkBgColor: 'dark:bg-emerald-900/30',
            onClick: () => navigate('/product/ghi/broker/commissions'),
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
                        {t('ghi.brokerPortal.noDashboard', 'No Data Available')}
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        {t(
                            'ghi.brokerPortal.noDashboardDesc',
                            'Your broker portfolio data could not be loaded.'
                        )}
                    </p>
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
                    {t('ghi.brokerPortal.title', 'Broker Dashboard')}
                </h1>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    {t(
                        'ghi.brokerPortal.subtitle',
                        'Portfolio overview and client management'
                    )}
                </p>
            </div>

            {/* ---- Stats Cards ---- */}
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {statCards.map((card) => (
                    <div
                        key={card.key}
                        className={
                            'flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 ' +
                            'shadow-sm dark:border-slate-700 dark:bg-slate-800'
                        }
                    >
                        <div
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${card.bgColor} ${card.darkBgColor}`}
                        >
                            {card.icon}
                        </div>
                        <div>
                            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                                {card.label}
                            </p>
                            <p className="mt-0.5 text-lg font-bold text-slate-900 dark:text-slate-100">
                                {card.value}
                            </p>
                        </div>
                    </div>
                ))}
            </div>

            {/* ---- Quick Actions ---- */}
            <div>
                <h2 className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-300">
                    {t('ghi.brokerPortal.quickActions', 'Quick Actions')}
                </h2>
                <div className="grid grid-cols-3 gap-3">
                    {quickActions.map((action) => (
                        <button
                            key={action.key}
                            type="button"
                            onClick={action.onClick}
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

            {/* ---- Main content: Client list + Renewal alerts ---- */}
            <div className="grid gap-5 lg:grid-cols-3">
                {/* Client list — 2 cols */}
                <div className="lg:col-span-2">
                    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800">
                        <h3 className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-300">
                            {t('ghi.brokerPortal.clients', 'Clients')} (
                            {filteredClients.length})
                        </h3>

                        {/* Search & Filter */}
                        <div className="mb-4 flex flex-col gap-2 sm:flex-row">
                            <div className="relative flex-1">
                                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                <input
                                    type="text"
                                    placeholder={t(
                                        'ghi.brokerPortal.searchClients',
                                        'Search clients...'
                                    )}
                                    value={searchTerm}
                                    onChange={(e) =>
                                        setSearchTerm(e.target.value)
                                    }
                                    className={
                                        'w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm ' +
                                        'text-slate-700 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none ' +
                                        'dark:border-slate-600 dark:bg-slate-700 dark:text-slate-300'
                                    }
                                />
                            </div>
                            <select
                                value={statusFilter}
                                onChange={(e) =>
                                    setStatusFilter(e.target.value)
                                }
                                className={
                                    'rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 ' +
                                    'focus:border-blue-500 focus:outline-none ' +
                                    'dark:border-slate-600 dark:bg-slate-700 dark:text-slate-300'
                                }
                            >
                                {STATUS_OPTION_KEYS.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                        {t(opt.labelKey, opt.labelFallback)}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Client cards */}
                        {filteredClients.length > 0 ? (
                            <div className="grid gap-3 sm:grid-cols-2">
                                {filteredClients.map((client) => (
                                    <BrokerClientCard
                                        key={client.clientId}
                                        client={client}
                                    />
                                ))}
                            </div>
                        ) : (
                            <p className="py-6 text-center text-sm text-slate-400">
                                {t(
                                    'ghi.brokerPortal.noClients',
                                    'No clients match your search criteria.'
                                )}
                            </p>
                        )}
                    </div>
                </div>

                {/* Renewal alerts — 1 col */}
                <div>
                    <RenewalAlertList clients={clients} />
                </div>
            </div>
        </div>
    )
}

export const BrokerDashboard: React.FC = () => (
    <ErrorBoundary label="Broker Dashboard">
        <BrokerDashboardContent />
    </ErrorBoundary>
)
