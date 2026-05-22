/**
 * GTLBrokerDashboard Page
 *
 * Broker dashboard with stats, quick actions, client cards,
 * and renewal alerts.
 */
import {
    Users,
    Shield,
    IndianRupee,
    Calendar,
    Plus,
    GitBranch,
    Wallet,
    Search,
} from 'lucide-react'
import React from 'react'
import { useNavigate } from 'react-router-dom'

import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { overridable } from '@/lib/overridable'
import { SectionLoader } from '@/components/ui/loading'
import { useTranslation } from '@/context/LanguageContext'
import { formatAmount } from '@/utils/formatters'

import { HRStatCards } from '../HRPortal/components/HRStatCards'

import { BrokerClientCard } from './components/BrokerClientCard'
import { RenewalAlertList } from './components/RenewalAlertList'
import { useBrokerDashboard } from './hooks/useBrokerDashboard'

// ============================================================================
// Component
// ============================================================================

export const GTLBrokerDashboard = overridable('GTLBrokerDashboard', () => {
    const { t } = useTranslation()
    const navigate = useNavigate()

    const {
        filteredClients,
        stats,
        search,
        setSearch,
        statusFilter,
        setStatusFilter,
        isLoading,
        error,
    } = useBrokerDashboard()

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
            key: 'totalClients',
            label: t('gtl.brokerPortal.totalClients', 'Total Clients'),
            value: stats ? String(stats.totalClients) : '--',
            icon: (
                <Users className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            ),
            bgColor: 'bg-blue-50',
            darkBgColor: 'dark:bg-blue-900/30',
        },
        {
            key: 'activePolicies',
            label: t('gtl.brokerPortal.activePolicies', 'Active Policies'),
            value: stats ? String(stats.activePolicies) : '--',
            icon: (
                <Shield className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            ),
            bgColor: 'bg-emerald-50',
            darkBgColor: 'dark:bg-emerald-900/30',
        },
        {
            key: 'totalPremium',
            label: t('gtl.brokerPortal.totalPremium', 'Total Premium'),
            value: stats ? formatAmount(stats.totalPremium) : '--',
            icon: (
                <IndianRupee className="h-5 w-5 text-violet-600 dark:text-violet-400" />
            ),
            bgColor: 'bg-violet-50',
            darkBgColor: 'dark:bg-violet-900/30',
        },
        {
            key: 'upcomingRenewals',
            label: t('gtl.brokerPortal.upcomingRenewals', 'Upcoming Renewals'),
            value: stats ? String(stats.upcomingRenewals) : '--',
            icon: (
                <Calendar className="h-5 w-5 text-amber-600 dark:text-amber-400" />
            ),
            bgColor: 'bg-amber-50',
            darkBgColor: 'dark:bg-amber-900/30',
        },
    ]

    const quickActions = [
        {
            key: 'newQuote',
            label: t('gtl.brokerPortal.newQuote', 'New Quote'),
            icon: <Plus className="h-5 w-5 text-blue-600 dark:text-blue-400" />,
            bgColor: 'bg-blue-50',
            darkBgColor: 'dark:bg-blue-900/30',
            onClick: () => navigate('/product/gtl/workspace'),
        },
        {
            key: 'pipeline',
            label: t('gtl.brokerPortal.viewPipeline', 'View Pipeline'),
            icon: (
                <GitBranch className="h-5 w-5 text-violet-600 dark:text-violet-400" />
            ),
            bgColor: 'bg-violet-50',
            darkBgColor: 'dark:bg-violet-900/30',
            onClick: () => navigate('/product/gtl/broker/pipeline'),
        },
        {
            key: 'commissions',
            label: t('gtl.brokerPortal.commissions', 'Commissions'),
            icon: (
                <Wallet className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            ),
            bgColor: 'bg-emerald-50',
            darkBgColor: 'dark:bg-emerald-900/30',
            onClick: () => navigate('/product/gtl/broker/commissions'),
        },
    ]

    return (
        <ErrorBoundary label="GTL Broker Dashboard">
            <div className="space-y-5 p-6">
                {error && (
                    <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-700 dark:border-red-800 dark:bg-red-900/20 dark:text-red-400">
                        {error}
                    </div>
                )}

                {/* Header */}
                <div>
                    <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                        {t('gtl.brokerPortal.title', 'GTL Broker Dashboard')}
                    </h1>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        {t(
                            'gtl.brokerPortal.subtitle',
                            'Group Term Life portfolio overview'
                        )}
                    </p>
                </div>

                {/* Stat Cards */}
                <HRStatCards cards={statCards} />

                {/* Quick Actions */}
                <div>
                    <h2 className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-300">
                        {t('gtl.brokerPortal.quickActions', 'Quick Actions')}
                    </h2>
                    <div className="grid grid-cols-3 gap-3">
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

                {/* Client Search & Filters */}
                <div className="flex flex-wrap items-center gap-3">
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                            type="text"
                            placeholder={t(
                                'gtl.brokerPortal.searchClients',
                                'Search clients...'
                            )}
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-700 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300"
                        />
                    </div>
                    <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 focus:border-blue-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300"
                    >
                        <option value="">
                            {t('gtl.brokerPortal.allStatuses', 'All Statuses')}
                        </option>
                        <option value="ACTIVE">
                            {t('gtl.brokerPortal.active', 'Active')}
                        </option>
                        <option value="RENEWAL_DUE">
                            {t('gtl.brokerPortal.renewalDue', 'Renewal Due')}
                        </option>
                        <option value="LAPSED">
                            {t('gtl.brokerPortal.lapsed', 'Lapsed')}
                        </option>
                    </select>
                </div>

                {/* Client Cards */}
                {filteredClients.length > 0 ? (
                    <div className="space-y-3">
                        {filteredClients.map((client) => (
                            <BrokerClientCard
                                key={client.clientId}
                                client={client}
                            />
                        ))}
                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 py-16 dark:border-slate-600">
                        <Users className="mb-3 h-8 w-8 text-slate-300 dark:text-slate-600" />
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            {t(
                                'gtl.brokerPortal.noClientsFound',
                                'No clients match your search.'
                            )}
                        </p>
                    </div>
                )}

                {/* Renewal Alerts */}
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800">
                    <h3 className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-300">
                        {t('gtl.brokerPortal.renewalAlerts', 'Renewal Alerts')}
                    </h3>
                    <RenewalAlertList clients={filteredClients} />
                </div>
            </div>
        </ErrorBoundary>
    )
})
