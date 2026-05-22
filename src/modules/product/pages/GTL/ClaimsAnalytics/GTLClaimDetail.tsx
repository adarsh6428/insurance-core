/**
 * GTLClaimDetail
 *
 * Death claim detail view showing member info, death details,
 * financial summary, nominee details, timeline, and documents.
 * Uses mock data for demo mode.
 */
import {
    ArrowLeft,
    User,
    Calendar,
    DollarSign,
    Users,
    FileText,
    AlertCircle,
    Clock,
    CheckCircle,
    XCircle,
} from 'lucide-react'
import React, { useState, useMemo } from 'react'
import { useParams, useNavigate } from 'react-router-dom'

import { IconButton } from '@/components/ui/Button'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { useTranslation } from '@/context/LanguageContext'

import { MOCK_GTL_CLAIM_DETAILS } from './data/mockClaimsData'
import { formatCurrencyShort } from './utils/chartUtils'

// ============================================================================
// Types
// ============================================================================

interface IClaimDetailSection {
    title: string
    icon: React.ReactNode
    items: { label: string; value: string }[]
}

type IClaimStatus =
    | 'SUBMITTED'
    | 'UNDER_REVIEW'
    | 'INVESTIGATION'
    | 'APPROVED'
    | 'PAID'
    | 'DENIED'

interface ITimelineEvent {
    status: string
    date: string
    description: string
    isComplete: boolean
}

// ============================================================================
// Status helpers
// ============================================================================

const STATUS_CONFIG: Record<
    string,
    { bg: string; text: string; icon: React.ReactNode }
> = {
    SUBMITTED: {
        bg: 'bg-blue-100 dark:bg-blue-900/30',
        text: 'text-blue-700 dark:text-blue-400',
        icon: <FileText className="h-4 w-4" />,
    },
    UNDER_REVIEW: {
        bg: 'bg-amber-100 dark:bg-amber-900/30',
        text: 'text-amber-700 dark:text-amber-400',
        icon: <Clock className="h-4 w-4" />,
    },
    OUTSTANDING: {
        bg: 'bg-amber-100 dark:bg-amber-900/30',
        text: 'text-amber-700 dark:text-amber-400',
        icon: <Clock className="h-4 w-4" />,
    },
    INVESTIGATION: {
        bg: 'bg-violet-100 dark:bg-violet-900/30',
        text: 'text-violet-700 dark:text-violet-400',
        icon: <AlertCircle className="h-4 w-4" />,
    },
    APPROVED: {
        bg: 'bg-emerald-100 dark:bg-emerald-900/30',
        text: 'text-emerald-700 dark:text-emerald-400',
        icon: <CheckCircle className="h-4 w-4" />,
    },
    PAID: {
        bg: 'bg-emerald-100 dark:bg-emerald-900/30',
        text: 'text-emerald-700 dark:text-emerald-400',
        icon: <CheckCircle className="h-4 w-4" />,
    },
    DENIED: {
        bg: 'bg-red-100 dark:bg-red-900/30',
        text: 'text-red-700 dark:text-red-400',
        icon: <XCircle className="h-4 w-4" />,
    },
}

// ============================================================================
// Info Card
// ============================================================================

const InfoSection: React.FC<{ section: IClaimDetailSection }> = ({
    section,
}) => (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800">
        <div className="mb-3 flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-700">
                {section.icon}
            </div>
            <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                {section.title}
            </h3>
        </div>
        <div className="space-y-2">
            {section.items.map((item) => (
                <div
                    key={item.label}
                    className="flex items-center justify-between"
                >
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                        {item.label}
                    </span>
                    <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                        {item.value}
                    </span>
                </div>
            ))}
        </div>
    </div>
)

// ============================================================================
// Component
// ============================================================================

export const GTLClaimDetail: React.FC = () => {
    const { t } = useTranslation()
    const { claimId } = useParams<{ claimId: string }>()
    const navigate = useNavigate()
    const [activeTab, setActiveTab] = useState<
        'details' | 'timeline' | 'documents'
    >('details')

    const detail = useMemo(() => {
        if (!claimId) return null
        return MOCK_GTL_CLAIM_DETAILS[claimId] ?? null
    }, [claimId])

    if (!claimId) {
        return (
            <div className="p-6">
                <div className="flex flex-col items-center justify-center py-20">
                    <AlertCircle className="mb-4 h-12 w-12 text-slate-300 dark:text-slate-600" />
                    <h3 className="mb-1 text-lg font-semibold text-slate-700 dark:text-slate-300">
                        {t('gtl.claims.noClaimId', 'No Claim ID')}
                    </h3>
                </div>
            </div>
        )
    }

    if (!detail) {
        return (
            <div className="min-h-screen bg-gray-50 p-4 dark:bg-slate-900 sm:p-6 lg:p-8">
                <div className="mb-6 flex items-center gap-3">
                    <IconButton
                        icon={<ArrowLeft />}
                        variant="ghost"
                        size="sm"
                        onClick={() => navigate(-1)}
                        className="text-gray-500! hover:text-gray-700! dark:hover:text-gray-300!"
                    />
                    <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
                        {t('gtl.claims.detail.title', 'Claim Detail')}
                    </h1>
                </div>
                <div className="flex flex-col items-center justify-center py-20">
                    <AlertCircle className="mb-4 h-12 w-12 text-slate-300 dark:text-slate-600" />
                    <h3 className="mb-1 text-lg font-semibold text-slate-700 dark:text-slate-300">
                        {t('gtl.claims.detail.notFound', 'Claim Not Found')}
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        {t(
                            'gtl.claims.detail.notFoundDesc',
                            'No claim record found for ID: {id}'
                        ).replace('{id}', claimId)}
                    </p>
                </div>
            </div>
        )
    }

    const statusConfig = STATUS_CONFIG[detail.status] || STATUS_CONFIG.SUBMITTED

    const sections: IClaimDetailSection[] = [
        {
            title: t('gtl.claims.detail.memberInfo', 'Member Information'),
            icon: <User className="h-3.5 w-3.5 text-blue-500" />,
            items: [
                { label: 'Claim ID', value: claimId },
                { label: 'Member Name', value: detail.memberInfo.name },
                { label: 'Employee ID', value: detail.memberInfo.employeeId },
                { label: 'Age', value: `${detail.memberInfo.age} yrs` },
                { label: 'Gender', value: detail.memberInfo.gender },
                { label: 'Department', value: detail.memberInfo.department },
                { label: 'Designation', value: detail.memberInfo.designation },
                {
                    label: 'Occupation Class',
                    value: detail.memberInfo.occupationClass,
                },
            ],
        },
        {
            title: t('gtl.claims.detail.deathInfo', 'Death Details'),
            icon: <Calendar className="h-3.5 w-3.5 text-rose-500" />,
            items: [
                { label: 'Date of Death', value: detail.deathInfo.dateOfDeath },
                {
                    label: 'Cause of Death',
                    value: detail.deathInfo.causeOfDeath,
                },
                {
                    label: 'Place of Death',
                    value: detail.deathInfo.placeOfDeath,
                },
                {
                    label: 'Accident Indicator',
                    value: detail.deathInfo.accidentIndicator ? 'Yes' : 'No',
                },
                {
                    label: 'FIR Filed',
                    value: detail.deathInfo.firFiled ? 'Yes' : 'No',
                },
            ],
        },
        {
            title: t('gtl.claims.detail.financial', 'Financial Summary'),
            icon: <DollarSign className="h-3.5 w-3.5 text-emerald-500" />,
            items: [
                {
                    label: 'Sum Assured',
                    value: formatCurrencyShort(detail.financial.sumAssured),
                },
                {
                    label: 'Claimed Amount',
                    value: formatCurrencyShort(detail.financial.claimedAmount),
                },
                {
                    label: 'Approved Amount',
                    value:
                        detail.financial.approvedAmount > 0
                            ? formatCurrencyShort(
                                  detail.financial.approvedAmount
                              )
                            : '--',
                },
                {
                    label: 'Settled Amount',
                    value:
                        detail.financial.settledAmount > 0
                            ? formatCurrencyShort(
                                  detail.financial.settledAmount
                              )
                            : '--',
                },
            ],
        },
        {
            title: t('gtl.claims.detail.nominee', 'Nominee Details'),
            icon: <Users className="h-3.5 w-3.5 text-violet-500" />,
            items: [
                { label: 'Nominee Name', value: detail.nominee.name },
                { label: 'Relationship', value: detail.nominee.relationship },
                { label: 'Share %', value: `${detail.nominee.sharePercent}%` },
            ],
        },
    ]

    const timeline: ITimelineEvent[] = detail.timeline

    const tabs = [
        {
            key: 'details' as const,
            label: t('gtl.claims.detail.tabs.details', 'Details'),
        },
        {
            key: 'timeline' as const,
            label: t('gtl.claims.detail.tabs.timeline', 'Timeline'),
        },
        {
            key: 'documents' as const,
            label: t('gtl.claims.detail.tabs.documents', 'Documents'),
        },
    ]

    return (
        <ErrorBoundary label="GTL Claim Detail">
            <div className="min-h-screen bg-gray-50 p-4 dark:bg-slate-900 sm:p-6 lg:p-8">
                {/* Header */}
                <div className="mb-6 flex items-center gap-3">
                    <IconButton
                        icon={<ArrowLeft />}
                        variant="ghost"
                        size="sm"
                        onClick={() => navigate(-1)}
                        className="text-gray-500! hover:text-gray-700! dark:hover:text-gray-300!"
                    />
                    <div className="flex-1">
                        <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
                            {t('gtl.claims.detail.title', 'Claim Detail')}
                        </h1>
                        <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">
                            {claimId} &middot; {detail.memberInfo.name}
                        </p>
                    </div>
                    {/* Status badge */}
                    <div
                        className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 ${statusConfig.bg} ${statusConfig.text}`}
                    >
                        {statusConfig.icon}
                        <span className="text-xs font-medium">
                            {detail.status.replace('_', ' ')}
                        </span>
                    </div>
                </div>

                {/* Tabs */}
                <div className="mb-6 flex gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
                    {tabs.map((tab) => (
                        <button
                            key={tab.key}
                            type="button"
                            onClick={() => setActiveTab(tab.key)}
                            className={`flex-1 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                                activeTab === tab.key
                                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-slate-100'
                                    : 'text-slate-600 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                {/* Tab Content */}
                {activeTab === 'details' && (
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        {sections.map((section) => (
                            <InfoSection
                                key={section.title}
                                section={section}
                            />
                        ))}
                    </div>
                )}

                {activeTab === 'timeline' && (
                    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-slate-800">
                        <h3 className="mb-4 text-sm font-semibold text-slate-800 dark:text-slate-200">
                            {t(
                                'gtl.claims.detail.claimTimeline',
                                'Claim Timeline'
                            )}
                        </h3>
                        <div className="space-y-4">
                            {timeline.map((event, idx) => {
                                const config =
                                    STATUS_CONFIG[event.status] ||
                                    STATUS_CONFIG.SUBMITTED
                                return (
                                    <div
                                        key={`${event.status}-${idx}`}
                                        className="flex gap-3"
                                    >
                                        <div className="flex flex-col items-center">
                                            <div
                                                className={`flex h-8 w-8 items-center justify-center rounded-full ${
                                                    event.isComplete
                                                        ? config.bg
                                                        : 'bg-slate-100 dark:bg-slate-700'
                                                }`}
                                            >
                                                <span
                                                    className={
                                                        event.isComplete
                                                            ? config.text
                                                            : 'text-slate-400'
                                                    }
                                                >
                                                    {config.icon}
                                                </span>
                                            </div>
                                            {idx < timeline.length - 1 && (
                                                <div
                                                    className={`mt-1 w-0.5 flex-1 ${event.isComplete ? 'bg-primary-300 dark:bg-primary-600' : 'bg-slate-200 dark:bg-slate-700'}`}
                                                />
                                            )}
                                        </div>
                                        <div className="pb-4">
                                            <p
                                                className={`text-sm font-medium ${event.isComplete ? 'text-slate-800 dark:text-slate-200' : 'text-slate-400 dark:text-slate-500'}`}
                                            >
                                                {event.description}
                                            </p>
                                            <p className="text-xs text-slate-400 dark:text-slate-500">
                                                {event.date}
                                            </p>
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    </div>
                )}

                {activeTab === 'documents' && (
                    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 py-16 dark:border-slate-600">
                        <FileText className="mb-3 h-8 w-8 text-slate-300 dark:text-slate-600" />
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            {t(
                                'gtl.claims.detail.noDocuments',
                                'No documents uploaded. Required: Death Certificate, Nominee ID, FIR (if applicable).'
                            )}
                        </p>
                    </div>
                )}
            </div>
        </ErrorBoundary>
    )
}
