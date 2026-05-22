/**
 * GTL Quotation Detail
 *
 * Read-only detail view with 5 tabbed sections and sticky workflow action bar.
 * Mirrors the GHI QuotationDetail pattern.
 */
import {
    ArrowLeft,
    FileText,
    Users,
    Calculator,
    Clock,
    CheckCircle2,
    Shield,
    Loader2,
    BarChart3,
    Upload,
} from 'lucide-react'
import React, { useMemo } from 'react'
import { useParams, useNavigate } from 'react-router-dom'

import { PageLoader } from '@/components/ui'
import { Button, IconButton } from '@/components/ui/Button'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { overridable } from '@/lib/overridable'
import { formatCurrency } from '@/constants/currency'
import { useTranslation } from '@/context/LanguageContext'

import { GTL_PLAN_STATUS_LABELS, GTL_PLAN_STATUS_COLORS } from './constants/gtl'
import { useGTLQuotationDetail } from './hooks/useGTLQuotationDetail'
import type {
    DetailTab,
    WorkflowAction,
    IWorkflowActionConfig,
} from './hooks/useGTLQuotationDetail'

// =============================================================================
// Constants
// =============================================================================

const ACTION_VARIANT_CLASSES: Record<IWorkflowActionConfig['variant'], string> =
    {
        primary:
            'bg-primary-600 hover:bg-primary-700 dark:bg-primary-500 dark:hover:bg-primary-600 text-white',
        success:
            'bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-600 text-white',
        danger: 'bg-red-600 hover:bg-red-700 dark:bg-red-500 dark:hover:bg-red-600 text-white',
        warning:
            'bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-600 text-white',
    }

// =============================================================================
// Sub-components
// =============================================================================

const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
    const colorClass =
        GTL_PLAN_STATUS_COLORS[status] ||
        'bg-gray-100 text-gray-600 dark:bg-slate-700 dark:text-gray-400'
    const label = GTL_PLAN_STATUS_LABELS[status] || status
    return (
        <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${colorClass}`}
        >
            <CheckCircle2 className="w-3.5 h-3.5" />
            {label}
        </span>
    )
}

const SummaryCard: React.FC<{
    icon: React.ReactNode
    label: string
    value: string | number
    subValue?: string
}> = ({ icon, label, value, subValue }) => (
    <div className="flex items-center gap-4 p-4 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm">
        <div className="w-11 h-11 rounded-lg bg-primary-50 dark:bg-slate-700 flex items-center justify-center text-primary-600 dark:text-primary-400 flex-shrink-0">
            {icon}
        </div>
        <div className="flex flex-col min-w-0">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                {label}
            </span>
            <span className="text-base font-bold text-slate-900 dark:text-slate-100 truncate">
                {value}
            </span>
            {subValue && (
                <span className="text-xs text-slate-400 dark:text-slate-500 truncate">
                    {subValue}
                </span>
            )}
        </div>
    </div>
)

interface ITabConfig {
    id: DetailTab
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

export const GTLQuotationDetail = overridable('GTLQuotationDetail', () => {
    const { id } = useParams<{ id: string }>()
    const { t } = useTranslation()
    const navigate = useNavigate()

    const {
        activeTab,
        setActiveTab,
        selectedAction,
        handleActionSelect,
        remarks,
        setRemarks,
        isSubmitting,
        handleSubmitAction,
        availableActions,
        displayData,
        isLoading,
    } = useGTLQuotationDetail(id)

    const tabs: ITabConfig[] = useMemo(
        () => [
            {
                id: 'overview',
                label: t('gtl.detail.tabs.overview', 'Overview'),
                icon: <FileText className="w-4 h-4" />,
            },
            {
                id: 'coverage',
                label: t('gtl.detail.tabs.coverage', 'Coverage'),
                icon: <Shield className="w-4 h-4" />,
            },
            {
                id: 'demography',
                label: t('gtl.detail.tabs.demography', 'Demography'),
                icon: <BarChart3 className="w-4 h-4" />,
            },
            {
                id: 'history',
                label: t('gtl.detail.tabs.history', 'History'),
                icon: <Clock className="w-4 h-4" />,
            },
            {
                id: 'members',
                label: t('gtl.detail.tabs.members', 'Members'),
                icon: <Users className="w-4 h-4" />,
            },
        ],
        [t]
    )

    if (isLoading) return <PageLoader />

    const { overview, riders, demography, history, members } = displayData

    return (
        <ErrorBoundary label="GTL Quotation Detail">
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
                                    {t('gtl.detail.title', 'Quotation')} {id}
                                </h1>
                                <StatusBadge status={displayData.status} />
                            </div>
                            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                                {displayData.proposerName}
                            </p>
                        </div>
                    </div>
                    <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => navigate(`/product/gtl/uw/${id}`)}
                        className="px-4! py-2! text-sm! font-medium! border! border-slate-300! dark:border-slate-600! hover:bg-slate-50! dark:hover:bg-slate-700! text-slate-700! dark:text-slate-300!"
                    >
                        {t('gtl.detail.uwReview', 'UW Review')}
                    </Button>
                </div>

                {/* Summary Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                    <SummaryCard
                        icon={<FileText className="w-5 h-5" />}
                        label={t('gtl.detail.summary.proposer', 'Proposer')}
                        value={displayData.proposerName}
                    />
                    <SummaryCard
                        icon={<Users className="w-5 h-5" />}
                        label={t(
                            'gtl.detail.summary.totalLives',
                            'Total Lives'
                        )}
                        value={displayData.totalLives}
                    />
                    <SummaryCard
                        icon={<Calculator className="w-5 h-5" />}
                        label={t('gtl.detail.summary.premium', 'Premium')}
                        value={formatCurrency(displayData.totalPremium)}
                        subValue={`Rate: ${displayData.ratePerMille} per mille`}
                    />
                    <SummaryCard
                        icon={<CheckCircle2 className="w-5 h-5" />}
                        label={t('gtl.detail.summary.status', 'Status')}
                        value={displayData.statusLabel}
                    />
                </div>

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
                        {/* Overview Tab */}
                        {activeTab === 'overview' && (
                            <div className="space-y-6">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <DetailCard
                                        title={t(
                                            'gtl.detail.proposerDetails',
                                            'Proposer Details'
                                        )}
                                    >
                                        <KVRow
                                            label="Company Name"
                                            value={overview.proposerName}
                                        />
                                        <KVRow
                                            label="PAN"
                                            value={overview.proposerPAN}
                                        />
                                        <KVRow
                                            label="GSTIN"
                                            value={overview.proposerGSTIN}
                                        />
                                        <KVRow
                                            label="Business Type"
                                            value={overview.businessType}
                                        />
                                        <KVRow
                                            label="Policy Period"
                                            value={overview.policyPeriod}
                                        />
                                    </DetailCard>
                                    <DetailCard
                                        title={t(
                                            'gtl.detail.rmDetails',
                                            'RM & IMD Details'
                                        )}
                                    >
                                        <KVRow
                                            label="RM Name"
                                            value={overview.rmName}
                                        />
                                        <KVRow
                                            label="RM Code"
                                            value={overview.rmCode}
                                        />
                                        <KVRow
                                            label="IMD Name"
                                            value={overview.imdName}
                                        />
                                        <KVRow
                                            label="IMD Code"
                                            value={overview.imdCode}
                                        />
                                    </DetailCard>
                                    <DetailCard
                                        title={t(
                                            'gtl.detail.contactDetails',
                                            'Contact Information'
                                        )}
                                    >
                                        <KVRow
                                            label="Contact Person"
                                            value={overview.contactPerson}
                                        />
                                        <KVRow
                                            label="Email"
                                            value={overview.contactEmail}
                                        />
                                        <KVRow
                                            label="Phone"
                                            value={overview.contactPhone}
                                        />
                                    </DetailCard>
                                </div>
                            </div>
                        )}

                        {/* Coverage Tab */}
                        {activeTab === 'coverage' && (
                            <div className="space-y-4">
                                <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
                                    {t(
                                        'gtl.detail.ridersConfig',
                                        'Riders & Coverage Configuration'
                                    )}
                                </h3>
                                <div className="overflow-hidden rounded-xl border border-slate-200/60 dark:border-slate-700/60">
                                    <table className="w-full text-sm">
                                        <thead>
                                            <tr className="text-xs font-semibold uppercase tracking-wider text-white bg-gradient-to-r from-slate-600 to-slate-700">
                                                <th className="py-2.5 px-4 text-left">
                                                    Rider
                                                </th>
                                                <th className="py-2.5 px-4 text-center">
                                                    Status
                                                </th>
                                                <th className="py-2.5 px-4 text-right">
                                                    Sum Assured
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {riders.map((rider) => (
                                                <tr
                                                    key={rider.code}
                                                    className="border-b border-slate-100 dark:border-slate-700/50 last:border-0"
                                                >
                                                    <td className="py-3 px-4 text-slate-700 dark:text-slate-300">
                                                        <div>
                                                            <span className="font-medium">
                                                                {rider.name}
                                                            </span>
                                                            <span className="ml-2 text-xs text-slate-400">
                                                                ({rider.code})
                                                            </span>
                                                        </div>
                                                    </td>
                                                    <td className="py-3 px-4 text-center">
                                                        <span
                                                            className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                                                rider.enabled
                                                                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                                                                    : 'bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-400'
                                                            }`}
                                                        >
                                                            {rider.enabled
                                                                ? 'Enabled'
                                                                : 'Disabled'}
                                                        </span>
                                                    </td>
                                                    <td className="py-3 px-4 text-right tabular-nums font-medium text-slate-800 dark:text-slate-200">
                                                        {rider.enabled
                                                            ? formatCurrency(
                                                                  rider.saAmount
                                                              )
                                                            : '--'}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}

                        {/* Demography Tab */}
                        {activeTab === 'demography' && (
                            <div className="space-y-4">
                                <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
                                    {t(
                                        'gtl.detail.demographySummary',
                                        'Age-Band Demography Summary'
                                    )}
                                </h3>
                                <div className="overflow-hidden rounded-xl border border-slate-200/60 dark:border-slate-700/60">
                                    <table className="w-full text-sm">
                                        <thead>
                                            <tr className="text-xs font-semibold uppercase tracking-wider text-white bg-gradient-to-r from-slate-600 to-slate-700">
                                                <th className="py-2.5 px-4 text-left">
                                                    Age Band
                                                </th>
                                                <th className="py-2.5 px-4 text-right">
                                                    Lives
                                                </th>
                                                <th className="py-2.5 px-4 text-right">
                                                    Total SA
                                                </th>
                                                <th className="py-2.5 px-4 text-left">
                                                    Occupation Class
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {demography.map((row) => (
                                                <tr
                                                    key={row.ageBand}
                                                    className="border-b border-slate-100 dark:border-slate-700/50 last:border-0"
                                                >
                                                    <td className="py-3 px-4 font-medium text-slate-700 dark:text-slate-300">
                                                        {row.ageBand}
                                                    </td>
                                                    <td className="py-3 px-4 text-right tabular-nums text-slate-800 dark:text-slate-200">
                                                        {row.count}
                                                    </td>
                                                    <td className="py-3 px-4 text-right tabular-nums font-medium text-slate-800 dark:text-slate-200">
                                                        {formatCurrency(
                                                            row.sumAssured
                                                        )}
                                                    </td>
                                                    <td className="py-3 px-4 text-slate-600 dark:text-slate-400">
                                                        {row.occupationClass}
                                                    </td>
                                                </tr>
                                            ))}
                                            <tr className="bg-slate-50 dark:bg-slate-700/30 font-semibold">
                                                <td className="py-3 px-4 text-slate-800 dark:text-slate-200">
                                                    Total
                                                </td>
                                                <td className="py-3 px-4 text-right tabular-nums text-slate-800 dark:text-slate-200">
                                                    {demography.reduce(
                                                        (s, r) => s + r.count,
                                                        0
                                                    )}
                                                </td>
                                                <td className="py-3 px-4 text-right tabular-nums text-slate-800 dark:text-slate-200">
                                                    {formatCurrency(
                                                        demography.reduce(
                                                            (s, r) =>
                                                                s +
                                                                r.sumAssured,
                                                            0
                                                        )
                                                    )}
                                                </td>
                                                <td className="py-3 px-4 text-slate-600 dark:text-slate-400">
                                                    --
                                                </td>
                                            </tr>
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}

                        {/* History Tab */}
                        {activeTab === 'history' && (
                            <div className="space-y-4">
                                {history.hasPreviousPolicy ? (
                                    <DetailCard
                                        title={t(
                                            'gtl.detail.previousPolicy',
                                            'Previous Policy'
                                        )}
                                    >
                                        <KVRow
                                            label="Policy Number"
                                            value={
                                                history.previousPolicyNo || '--'
                                            }
                                        />
                                        <KVRow
                                            label="Insurer"
                                            value={
                                                history.previousInsurer || '--'
                                            }
                                        />
                                        <KVRow
                                            label="Premium"
                                            value={
                                                history.previousPremium
                                                    ? formatCurrency(
                                                          history.previousPremium
                                                      )
                                                    : '--'
                                            }
                                        />
                                        <KVRow
                                            label="Lives"
                                            value={
                                                history.previousLives
                                                    ? String(
                                                          history.previousLives
                                                      )
                                                    : '--'
                                            }
                                        />
                                        <KVRow
                                            label="Sum Assured"
                                            value={
                                                history.previousSA
                                                    ? formatCurrency(
                                                          history.previousSA
                                                      )
                                                    : '--'
                                            }
                                        />
                                        <KVRow
                                            label="Claims Count"
                                            value={
                                                history.claimsCount !==
                                                undefined
                                                    ? String(
                                                          history.claimsCount
                                                      )
                                                    : '--'
                                            }
                                        />
                                        <KVRow
                                            label="Claims Amount"
                                            value={
                                                history.claimsAmount
                                                    ? formatCurrency(
                                                          history.claimsAmount
                                                      )
                                                    : '--'
                                            }
                                        />
                                    </DetailCard>
                                ) : (
                                    <div className="flex flex-col items-center justify-center py-12 text-center">
                                        <Clock className="w-10 h-10 text-slate-300 dark:text-slate-600 mb-3" />
                                        <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">
                                            {t(
                                                'gtl.detail.newBusiness',
                                                'New Business'
                                            )}
                                        </h3>
                                        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm">
                                            {t(
                                                'gtl.detail.noPreviousPolicy',
                                                'This is a new business quotation with no previous policy history.'
                                            )}
                                        </p>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Members Tab */}
                        {activeTab === 'members' && (
                            <div className="space-y-4">
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                    <div className="rounded-xl bg-slate-50 dark:bg-slate-700/30 border border-slate-200/60 dark:border-slate-600/40 p-4 text-center">
                                        <Users className="w-5 h-5 mx-auto text-primary-500 mb-2" />
                                        <span className="text-2xl font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                                            {members.totalMembers}
                                        </span>
                                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                                            Total Members
                                        </p>
                                    </div>
                                    <div className="rounded-xl bg-slate-50 dark:bg-slate-700/30 border border-slate-200/60 dark:border-slate-600/40 p-4 text-center">
                                        <Upload className="w-5 h-5 mx-auto text-blue-500 mb-2" />
                                        <span className="text-lg font-bold text-slate-800 dark:text-slate-200">
                                            {members.uploadDate}
                                        </span>
                                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                                            Upload Date
                                        </p>
                                    </div>
                                    <div className="rounded-xl bg-slate-50 dark:bg-slate-700/30 border border-slate-200/60 dark:border-slate-600/40 p-4 text-center">
                                        <CheckCircle2 className="w-5 h-5 mx-auto text-emerald-500 mb-2" />
                                        <span className="text-2xl font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                                            {members.dataQualityScore}%
                                        </span>
                                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                                            Data Quality Score
                                        </p>
                                    </div>
                                </div>
                                <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() =>
                                        navigate(
                                            `/product/gtl/member-upload/${id}`
                                        )
                                    }
                                    className="inline-flex items-center gap-2 border! border-slate-300! dark:border-slate-600! px-4! py-2! text-sm! font-medium! text-slate-700! dark:text-slate-300! hover:bg-slate-50! dark:hover:bg-slate-700!"
                                >
                                    <Upload className="w-4 h-4" />
                                    {t(
                                        'gtl.detail.viewUpload',
                                        'View Member Upload'
                                    )}
                                </Button>
                            </div>
                        )}
                    </div>
                </div>

                {/* Workflow Action Bar (Sticky Bottom) */}
                <div className="fixed bottom-0 left-0 right-0 z-30 bg-white dark:bg-slate-800 border-t border-slate-200 dark:border-slate-700 shadow-lg">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3">
                        {selectedAction && (
                            <div className="mb-3">
                                <label
                                    htmlFor="gtl-workflow-remarks"
                                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                                >
                                    {t('gtl.detail.remarks', 'Remarks')}
                                    <span className="text-red-500 ml-0.5">
                                        *
                                    </span>
                                </label>
                                <textarea
                                    id="gtl-workflow-remarks"
                                    value={remarks}
                                    onChange={(e) => setRemarks(e.target.value)}
                                    placeholder={t(
                                        'gtl.detail.remarksPlaceholder',
                                        'Enter remarks for this action...'
                                    )}
                                    rows={2}
                                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none"
                                />
                            </div>
                        )}

                        <div className="flex items-center justify-between gap-3">
                            <p className="text-xs text-slate-500 dark:text-slate-400 hidden sm:block">
                                {t(
                                    'gtl.detail.selectAction',
                                    'Select an action to proceed'
                                )}
                            </p>
                            <div className="flex items-center gap-2 flex-wrap">
                                {availableActions.map((action) => {
                                    const isSelected =
                                        selectedAction === action.code
                                    return (
                                        <button
                                            key={action.code}
                                            type="button"
                                            onClick={() =>
                                                handleActionSelect(action.code)
                                            }
                                            className={`px-4 py-2 text-sm font-medium rounded-lg transition-all ${
                                                isSelected
                                                    ? `${ACTION_VARIANT_CLASSES[action.variant]} ring-2 ring-offset-2 ring-offset-white dark:ring-offset-slate-800`
                                                    : 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600'
                                            }`}
                                        >
                                            {action.label}
                                        </button>
                                    )
                                })}

                                {selectedAction && (
                                    <Button
                                        size="sm"
                                        onClick={handleSubmitAction}
                                        disabled={
                                            isSubmitting ||
                                            remarks.trim() === ''
                                        }
                                        className="ml-2 px-5! py-2! text-sm! font-semibold! bg-primary-600! hover:bg-primary-700! dark:bg-primary-500! dark:hover:bg-primary-600! text-white! flex items-center gap-2"
                                    >
                                        {isSubmitting && (
                                            <Loader2 className="w-4 h-4 animate-spin" />
                                        )}
                                        {t('gtl.detail.submit', 'Submit')}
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

// =============================================================================
// Helper Sub-components
// =============================================================================

const DetailCard: React.FC<{ title: string; children: React.ReactNode }> = ({
    title,
    children,
}) => (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800">
        <h4 className="mb-3 text-sm font-semibold text-slate-800 dark:text-slate-200">
            {title}
        </h4>
        <div className="space-y-2">{children}</div>
    </div>
)

const KVRow: React.FC<{ label: string; value: string }> = ({
    label,
    value,
}) => (
    <div className="flex items-center justify-between">
        <span className="text-xs text-slate-500 dark:text-slate-400">
            {label}
        </span>
        <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
            {value}
        </span>
    </div>
)
