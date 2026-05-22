/**
 * GTLPolicyDetail
 *
 * Main policy detail page with header, summary cards, 8-tab layout,
 * and sticky action bar. Mirrors GTLQuotationDetail layout pattern.
 */
import {
    ArrowLeft,
    FileText,
    Users,
    Shield,
    AlertCircle,
    IndianRupee,
    ClipboardList,
    Clock,
    Folder,
    CheckCircle2,
    Download,
    RefreshCw,
    XCircle,
} from 'lucide-react'
import React, { useMemo } from 'react'
import { useParams, useNavigate } from 'react-router-dom'

import { PageLoader } from '@/components/ui'
import { Button, IconButton } from '@/components/ui/Button'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { overridable } from '@/lib/overridable'
import { useTranslation } from '@/context/LanguageContext'

import { PolicyClaimsTab } from './components/PolicyClaimsTab'
import { PolicyCoverageTab } from './components/PolicyCoverageTab'
import { PolicyDocumentsTab } from './components/PolicyDocumentsTab'
import { PolicyEndorsementsTab } from './components/PolicyEndorsementsTab'
import { PolicyMembersTab } from './components/PolicyMembersTab'
import { PolicyOverviewTab } from './components/PolicyOverviewTab'
import { PolicyPremiumTab } from './components/PolicyPremiumTab'
import { PolicySummaryCards } from './components/PolicySummaryCards'
import { PolicyTimelineTab } from './components/PolicyTimelineTab'
import { useGTLPolicyDetail } from './hooks/useGTLPolicyDetail'
import { POLICY_STATUS_CONFIG } from './types'
import type { PolicyDetailTab } from './types'

// =============================================================================
// Tab Config
// =============================================================================

interface ITabConfig {
    id: PolicyDetailTab
    label: string
    icon: React.ReactNode
}

const TabButton: React.FC<{
    tab: ITabConfig
    isActive: boolean
    onClick: () => void
}> = ({ tab, isActive, onClick }) => (
    <button
        type="button"
        onClick={onClick}
        className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
            isActive
                ? 'border-primary-500 text-primary-600 dark:text-primary-400 dark:border-primary-400'
                : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
        }`}
    >
        {tab.icon}
        {tab.label}
    </button>
)

// =============================================================================
// Main Component
// =============================================================================

export const GTLPolicyDetail = overridable('GTLPolicyDetail', () => {
    const { policyId } = useParams<{ policyId: string }>()
    const { t } = useTranslation()
    const navigate = useNavigate()

    const {
        activeTab,
        setActiveTab,
        data,
        isLoading,
        memberSearch,
        setMemberSearch,
        claimsStatusFilter,
        setClaimsStatusFilter,
        expandedMemberId,
        toggleMemberExpand,
        handleEndorse,
        handleRenew,
        handleDownloadSchedule,
        handleCancelPolicy,
        canEndorse,
        canRenew,
        canCancel,
    } = useGTLPolicyDetail(policyId)

    const tabs: ITabConfig[] = useMemo(
        () => [
            {
                id: 'overview',
                label: t('gtl.policyDetail.tabs.overview', 'Overview'),
                icon: <FileText className="w-4 h-4" />,
            },
            {
                id: 'members',
                label: t('gtl.policyDetail.tabs.members', 'Members'),
                icon: <Users className="w-4 h-4" />,
            },
            {
                id: 'coverage',
                label: t('gtl.policyDetail.tabs.coverage', 'Coverage'),
                icon: <Shield className="w-4 h-4" />,
            },
            {
                id: 'claims',
                label: t('gtl.policyDetail.tabs.claims', 'Claims'),
                icon: <AlertCircle className="w-4 h-4" />,
            },
            {
                id: 'premium',
                label: t('gtl.policyDetail.tabs.premium', 'Premium'),
                icon: <IndianRupee className="w-4 h-4" />,
            },
            {
                id: 'endorsements',
                label: t('gtl.policyDetail.tabs.endorsements', 'Endorsements'),
                icon: <ClipboardList className="w-4 h-4" />,
            },
            {
                id: 'documents',
                label: t('gtl.policyDetail.tabs.documents', 'Documents'),
                icon: <Folder className="w-4 h-4" />,
            },
            {
                id: 'timeline',
                label: t('gtl.policyDetail.tabs.timeline', 'Timeline'),
                icon: <Clock className="w-4 h-4" />,
            },
        ],
        [t]
    )

    if (isLoading) return <PageLoader />

    if (!policyId) {
        return (
            <div className="p-6">
                <div className="flex flex-col items-center justify-center py-20">
                    <AlertCircle className="mb-4 h-12 w-12 text-slate-300 dark:text-slate-600" />
                    <h3 className="mb-1 text-lg font-semibold text-slate-700 dark:text-slate-300">
                        {t('gtl.policyDetail.noPolicyId', 'No Policy ID')}
                    </h3>
                </div>
            </div>
        )
    }

    const statusConfig =
        POLICY_STATUS_CONFIG[data.overview.status] ||
        POLICY_STATUS_CONFIG.PENDING

    return (
        <ErrorBoundary label="GTL Policy Detail">
            <div className="flex flex-col min-h-full pb-24">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                    <div className="flex items-center gap-4">
                        <IconButton
                            icon={<ArrowLeft />}
                            variant="ghost"
                            onClick={() => navigate('/product/gtl/workspace')}
                            className="text-slate-600! dark:text-slate-400! hover:bg-slate-100! dark:hover:bg-slate-800!"
                        />
                        <div className="flex flex-col">
                            <div className="flex items-center gap-3">
                                <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                                    {data.overview.policyNumber}
                                </h1>
                                <span
                                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${statusConfig.color}`}
                                >
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    {statusConfig.label}
                                </span>
                            </div>
                            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                                {data.overview.policyholderName} —{' '}
                                {data.overview.planName}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Summary Cards */}
                <PolicySummaryCards
                    totalLives={data.totalLives}
                    totalSA={data.totalSA}
                    totalPremium={data.totalPremium}
                    nextDueDate={data.nextDueDate}
                />

                {/* Tabbed Content */}
                <div className="flex-1 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
                    {/* Tab Bar */}
                    <div className="border-b border-slate-200 dark:border-slate-700 px-4 overflow-x-auto">
                        <div className="flex gap-1">
                            {tabs.map((tab) => (
                                <TabButton
                                    key={tab.id}
                                    tab={tab}
                                    isActive={activeTab === tab.id}
                                    onClick={() => setActiveTab(tab.id)}
                                />
                            ))}
                        </div>
                    </div>

                    {/* Tab Content */}
                    <div className="p-6">
                        {activeTab === 'overview' && (
                            <PolicyOverviewTab
                                overview={data.overview}
                                groupProfile={data.groupProfile}
                                saConfig={data.saConfig}
                            />
                        )}
                        {activeTab === 'members' && (
                            <PolicyMembersTab
                                members={data.members}
                                searchTerm={memberSearch}
                                onSearchChange={setMemberSearch}
                                expandedMemberId={expandedMemberId}
                                onToggleExpand={toggleMemberExpand}
                            />
                        )}
                        {activeTab === 'coverage' && (
                            <PolicyCoverageTab
                                coverage={data.coverage}
                                occupationCoverage={data.occupationCoverage}
                            />
                        )}
                        {activeTab === 'claims' && (
                            <PolicyClaimsTab
                                kpi={data.claimsKPI}
                                claims={data.claims}
                                statusFilter={claimsStatusFilter}
                                onStatusFilterChange={setClaimsStatusFilter}
                            />
                        )}
                        {activeTab === 'premium' && (
                            <PolicyPremiumTab
                                breakdown={data.premiumBreakdown}
                                schedule={data.premiumSchedule}
                                paymentInfo={data.paymentInfo}
                                totalPremium={data.totalPremium}
                                premiumAccount={data.premiumAccount}
                            />
                        )}
                        {activeTab === 'endorsements' && (
                            <PolicyEndorsementsTab
                                endorsements={data.endorsements}
                            />
                        )}
                        {activeTab === 'documents' && <PolicyDocumentsTab />}
                        {activeTab === 'timeline' && (
                            <PolicyTimelineTab events={data.timeline} />
                        )}
                    </div>
                </div>

                {/* Sticky Action Bar */}
                <div className="fixed bottom-0 left-0 right-0 z-30 bg-white dark:bg-slate-800 border-t border-slate-200 dark:border-slate-700 shadow-lg">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3">
                        <div className="flex items-center justify-between gap-3">
                            <p className="text-xs text-slate-500 dark:text-slate-400 hidden sm:block">
                                {t(
                                    'gtl.policyDetail.policyActions',
                                    'Policy Actions'
                                )}
                            </p>
                            <div className="flex items-center gap-2 flex-wrap">
                                {canEndorse && (
                                    <Button
                                        size="sm"
                                        onClick={handleEndorse}
                                        className="px-4! py-2! text-sm! font-medium! bg-blue-600! hover:bg-blue-700! dark:bg-blue-500! dark:hover:bg-blue-600! text-white!"
                                    >
                                        <ClipboardList className="w-4 h-4 inline mr-1.5" />
                                        {t(
                                            'gtl.policyDetail.endorse',
                                            'Endorse'
                                        )}
                                    </Button>
                                )}
                                {canRenew && (
                                    <Button
                                        size="sm"
                                        onClick={handleRenew}
                                        className="px-4! py-2! text-sm! font-medium! bg-violet-600! hover:bg-violet-700! dark:bg-violet-500! dark:hover:bg-violet-600! text-white!"
                                    >
                                        <RefreshCw className="w-4 h-4 inline mr-1.5" />
                                        {t('gtl.policyDetail.renew', 'Renew')}
                                    </Button>
                                )}
                                <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={handleDownloadSchedule}
                                    className="px-4! py-2! text-sm! font-medium! bg-slate-100! dark:bg-slate-700! text-slate-700! dark:text-slate-300! hover:bg-slate-200! dark:hover:bg-slate-600!"
                                >
                                    <Download className="w-4 h-4 inline mr-1.5" />
                                    {t(
                                        'gtl.policyDetail.downloadSchedule',
                                        'Download Schedule'
                                    )}
                                </Button>
                                {canCancel && (
                                    <Button
                                        size="sm"
                                        onClick={handleCancelPolicy}
                                        className="px-4! py-2! text-sm! font-medium! bg-red-100! dark:bg-red-900/20! text-red-700! dark:text-red-400! hover:bg-red-200! dark:hover:bg-red-900/40!"
                                    >
                                        <XCircle className="w-4 h-4 inline mr-1.5" />
                                        {t(
                                            'gtl.policyDetail.cancel',
                                            'Cancel Policy'
                                        )}
                                    </Button>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </ErrorBoundary>
    )
})
