/**
 * ClaimsWorkspace - Main claims workspace with queue tabs, filter bar, and claims table
 */
import React, { useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from '@/context/LanguageContext'
import { Plus, Search, RefreshCw, Filter } from 'lucide-react'
import { ClaimsQueueTable } from './components/ClaimsQueueTable'
import { ClaimsDashboardKPIs } from './components/ClaimsDashboardKPIs'
import { useClaimsWorkspace } from './hooks/useClaimsWorkspace'
import type { ClaimItem } from '@/services/claimService'
import type { ClaimQueueView } from '@/types/claimProcessing.types'

const STATUS_OPTION_KEYS = [
    {
        value: 'INIT',
        labelKey: 'claims.status.initiated',
        labelFallback: 'Initiated',
    },
    { value: 'OPEN', labelKey: 'claims.status.open', labelFallback: 'Open' },
    {
        value: 'INPR',
        labelKey: 'claims.status.inProgress',
        labelFallback: 'In Progress',
    },
    {
        value: 'UNDR',
        labelKey: 'claims.status.underReview',
        labelFallback: 'Under Review',
    },
    {
        value: 'SURV',
        labelKey: 'claims.status.surveyPending',
        labelFallback: 'Survey Pending',
    },
    {
        value: 'APPR',
        labelKey: 'claims.status.approved',
        labelFallback: 'Approved',
    },
    {
        value: 'REJT',
        labelKey: 'claims.status.rejected',
        labelFallback: 'Rejected',
    },
    {
        value: 'HOLD',
        labelKey: 'claims.status.onHold',
        labelFallback: 'On Hold',
    },
]

const SOURCE_OPTION_KEYS = [
    { value: 'MOTR', labelKey: 'claims.source.motor', labelFallback: 'Motor' },
    {
        value: 'HLTH',
        labelKey: 'claims.source.health',
        labelFallback: 'Health',
    },
    {
        value: 'PROP',
        labelKey: 'claims.source.property',
        labelFallback: 'Property',
    },
    {
        value: 'LIAB',
        labelKey: 'claims.source.liability',
        labelFallback: 'Liability',
    },
    {
        value: 'MARN',
        labelKey: 'claims.source.marine',
        labelFallback: 'Marine',
    },
]

const QUEUE_TABS: Array<{
    key: ClaimQueueView
    labelKey: string
    fallback: string
}> = [
    { key: 'myQueue', labelKey: 'claims.tabs.myQueue', fallback: 'My Queue' },
    { key: 'pool', labelKey: 'claims.tabs.pool', fallback: 'Pool' },
    { key: 'all', labelKey: 'claims.tabs.allClaims', fallback: 'All Claims' },
]

const ClaimsWorkspace: React.FC = () => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const {
        claims,
        isLoading,
        activeView,
        filters,
        myQueueCount,
        poolCount,
        allCount,
        setActiveView,
        setStatusFilter,
        setSourceFilter,
        setSearchTerm,
        refreshClaims,
    } = useClaimsWorkspace()

    const queueCounts: Record<ClaimQueueView, number> = {
        myQueue: myQueueCount,
        pool: poolCount,
        all: allCount,
    }

    const handleRowClick = useCallback(
        (claim: ClaimItem) => {
            navigate(`/product/claims/${claim.claimid}`)
        },
        [navigate]
    )

    const handleNewClaim = useCallback(() => {
        navigate('/product/claims/intimate')
    }, [navigate])

    const handleStatusChange = useCallback(
        (e: React.ChangeEvent<HTMLSelectElement>) => {
            const value = e.target.value
            setStatusFilter(value ? [value] : [])
        },
        [setStatusFilter]
    )

    const handleSourceChange = useCallback(
        (e: React.ChangeEvent<HTMLSelectElement>) => {
            const value = e.target.value
            setSourceFilter(value ? [value] : [])
        },
        [setSourceFilter]
    )

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-slate-900 p-4 sm:p-6 lg:p-8 space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                        {t('claims.workspace.title', 'Claims Workspace')}
                    </h1>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-0.5">
                        {t(
                            'claims.workspace.subtitle',
                            'Manage and process insurance claims'
                        )}
                    </p>
                </div>
                <button
                    type="button"
                    onClick={handleNewClaim}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium bg-primary-600 hover:bg-primary-700 text-white rounded-lg shadow-sm transition-colors"
                >
                    <Plus className="w-4 h-4" />
                    {t(
                        'claims.workspace.intimateNewClaim',
                        'Intimate New Claim'
                    )}
                </button>
            </div>

            {/* KPI Dashboard */}
            <ClaimsDashboardKPIs claims={claims} />

            {/* Queue tabs */}
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
                <div className="flex border-b border-slate-200 dark:border-slate-700">
                    {QUEUE_TABS.map(({ key, labelKey, fallback }) => (
                        <button
                            key={key}
                            type="button"
                            onClick={() => setActiveView(key)}
                            className={`flex items-center gap-2 px-5 py-3 text-sm font-medium border-b-2 transition-colors ${
                                activeView === key
                                    ? 'border-primary-500 text-primary-600 dark:text-primary-400'
                                    : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-300'
                            }`}
                        >
                            {t(labelKey, fallback)}
                            <span
                                className={`text-xs px-2 py-0.5 rounded-full ${
                                    activeView === key
                                        ? 'bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-400'
                                        : 'bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-400'
                                }`}
                            >
                                {queueCounts[key]}
                            </span>
                        </button>
                    ))}
                </div>

                {/* Filter bar */}
                <div className="p-4 border-b border-slate-100 dark:border-slate-700/50">
                    <div className="flex flex-wrap items-center gap-3">
                        {/* Search */}
                        <div className="relative flex-1 min-w-[200px] max-w-sm">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                            <input
                                type="text"
                                value={filters.searchTerm || ''}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                placeholder={t(
                                    'claims.workspace.searchPlaceholder',
                                    'Search claims...'
                                )}
                                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                            />
                        </div>

                        {/* Status filter */}
                        <div className="flex items-center gap-1.5">
                            <Filter className="w-4 h-4 text-slate-400" />
                            <select
                                value={filters.status?.[0] || ''}
                                onChange={handleStatusChange}
                                className="px-3 py-2 text-sm border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                            >
                                <option value="">
                                    {t(
                                        'claims.filter.allStatuses',
                                        'All Statuses'
                                    )}
                                </option>
                                {STATUS_OPTION_KEYS.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                        {t(opt.labelKey, opt.labelFallback)}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Source filter */}
                        <select
                            value={filters.claimType?.[0] || ''}
                            onChange={handleSourceChange}
                            className="px-3 py-2 text-sm border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                        >
                            <option value="">
                                {t('claims.filter.allSources', 'All Sources')}
                            </option>
                            {SOURCE_OPTION_KEYS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                    {t(opt.labelKey, opt.labelFallback)}
                                </option>
                            ))}
                        </select>

                        {/* Refresh */}
                        <button
                            type="button"
                            onClick={refreshClaims}
                            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
                            title={t('common.refresh', 'Refresh')}
                        >
                            <RefreshCw className="w-4 h-4" />
                        </button>
                    </div>
                </div>

                {/* Claims table */}
                <div className="p-4">
                    <ClaimsQueueTable
                        claims={claims}
                        isLoading={isLoading}
                        onRowClick={handleRowClick}
                        emptyMessage={
                            activeView === 'myQueue'
                                ? t(
                                      'claims.workspace.noMyQueue',
                                      'No claims in your queue'
                                  )
                                : activeView === 'pool'
                                  ? t(
                                        'claims.workspace.noPool',
                                        'No unassigned claims in pool'
                                    )
                                  : t(
                                        'claims.workspace.noClaims',
                                        'No claims found'
                                    )
                        }
                    />
                </div>
            </div>
        </div>
    )
}

export { ClaimsWorkspace }
