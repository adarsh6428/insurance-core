/**
 * MotorClaimDetail
 * Full detail view for a single motor insurance claim.
 * Tabs: Claim Info | Survey Report | Settlement | Documents | Timeline
 */

import {
    ArrowLeft,
    CheckCircle,
    ClipboardList,
    FileSearch,
    UserCheck,
    X,
} from 'lucide-react'
import React from 'react'
import { useNavigate, useParams } from 'react-router-dom'

import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { PageLoader } from '@/components/ui'
import { useTranslation } from '@/context/LanguageContext'
import { overridable } from '@/lib/overridable'

import {
    ClaimDetailOverviewTab,
    ClaimDocumentsTab,
    ClaimSettlementTab,
    ClaimStatusBadge,
    ClaimSurveyTab,
    ClaimTimelineTab,
    ClaimTypeTag,
} from './components'
import type { ClaimDetailTab } from './hooks/useMotorClaims'
import { useMotorClaims } from './hooks/useMotorClaims'

// ─── Tab config ───────────────────────────────────────────────────────────────

const TABS: Array<{ id: ClaimDetailTab; label: string }> = [
    { id: 'info', label: 'Claim Info' },
    { id: 'survey', label: 'Survey Report' },
    { id: 'settlement', label: 'Settlement' },
    { id: 'documents', label: 'Documents' },
    { id: 'timeline', label: 'Timeline' },
]

// ─── Component ────────────────────────────────────────────────────────────────

export const MotorClaimDetail = overridable('MotorClaimDetail', () => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const { claimId } = useParams<{ claimId: string }>()

    const {
        claimDetail,
        isLoadingDetail,
        activeTab,
        setActiveTab,
        handleUpdateStatus,
        handleAssignSurveyor,
        handleApproveClaim,
        handleRejectClaim,
    } = useMotorClaims()

    if (isLoadingDetail) {
        return <PageLoader />
    }

    if (!claimDetail) {
        return (
            <div className="min-h-screen bg-gray-50 dark:bg-slate-900 p-8 flex items-center justify-center">
                <p className="text-sm text-gray-500 dark:text-gray-400">
                    {t('motor.claims.detail.notFound', 'Claim not found.')}
                </p>
            </div>
        )
    }

    const claim = claimDetail
    const isFiledOrSurveyPending =
        claim.claimStatus === 'FILED' || claim.claimStatus === 'SURVEY_PENDING'
    const isUnderReview = claim.claimStatus === 'UNDER_REVIEW'
    const isApprovedOrPaid =
        claim.claimStatus === 'APPROVED' || claim.claimStatus === 'PAID'

    return (
        <ErrorBoundary label="Motor Claim Detail">
            <div className="min-h-screen bg-gray-50 dark:bg-slate-900 p-4 sm:p-6 lg:p-8">
                {/* Back navigation */}
                <button
                    type="button"
                    onClick={() => navigate('/product/motor/claims')}
                    className="inline-flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400
                               hover:text-gray-900 dark:hover:text-gray-100 mb-4 transition-colors"
                >
                    <ArrowLeft className="w-4 h-4" />
                    {t('motor.claims.detail.backToClaims', 'Back to Claims')}
                </button>

                {/* Header */}
                <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-6 mb-6">
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                        <div>
                            <div className="flex flex-wrap items-center gap-2 mb-2">
                                <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100">
                                    {claim.claimNumber}
                                </h1>
                                <ClaimTypeTag type={claim.claimType} />
                                <ClaimStatusBadge status={claim.claimStatus} />
                            </div>
                            <p className="text-sm text-gray-500 dark:text-gray-400">
                                {claim.vehicleSnapshot.registrationNumber}
                                {' · '}
                                {claim.vehicleSnapshot.make}{' '}
                                {claim.vehicleSnapshot.model}
                                {' · '}
                                {claim.policyNumber}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Tabs */}
                <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 mb-6 overflow-hidden">
                    <div className="flex overflow-x-auto border-b border-gray-200 dark:border-slate-700">
                        {TABS.map((tab) => (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setActiveTab(tab.id)}
                                className={`flex-shrink-0 px-5 py-3 text-sm font-medium border-b-2 transition-colors ${
                                    activeTab === tab.id
                                        ? 'border-primary-600 text-primary-600 dark:border-primary-400 dark:text-primary-400'
                                        : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
                                }`}
                            >
                                {t(`motor.claims.tab.${tab.id}`, tab.label)}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Tab Content */}
                <div className="mb-24">
                    {activeTab === 'info' && (
                        <ClaimDetailOverviewTab claim={claim} />
                    )}
                    {activeTab === 'survey' && <ClaimSurveyTab claim={claim} />}
                    {activeTab === 'settlement' && (
                        <ClaimSettlementTab claim={claim} />
                    )}
                    {activeTab === 'documents' && (
                        <ClaimDocumentsTab documents={claim.claimDocuments} />
                    )}
                    {activeTab === 'timeline' && (
                        <ClaimTimelineTab events={claim.claimTimeline} />
                    )}
                </div>

                {/* Sticky Action Bar */}
                <div className="fixed bottom-0 left-0 right-0 bg-white dark:bg-slate-800 border-t border-gray-200 dark:border-slate-700 px-6 py-4 z-10">
                    <div className="max-w-screen-xl mx-auto flex flex-wrap items-center gap-3 justify-end">
                        {/* Update Status — always visible */}
                        <button
                            type="button"
                            onClick={handleUpdateStatus}
                            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium
                                       bg-slate-100 hover:bg-slate-200 text-slate-700
                                       dark:bg-slate-700 dark:hover:bg-slate-600 dark:text-slate-300
                                       transition-colors"
                        >
                            <ClipboardList className="w-4 h-4" />
                            {t(
                                'motor.claims.action.updateStatus',
                                'Update Status'
                            )}
                        </button>

                        {/* Assign Surveyor */}
                        {isFiledOrSurveyPending && (
                            <button
                                type="button"
                                onClick={handleAssignSurveyor}
                                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium
                                           bg-blue-600 hover:bg-blue-700 text-white
                                           dark:bg-blue-500 dark:hover:bg-blue-600
                                           transition-colors"
                            >
                                <UserCheck className="w-4 h-4" />
                                {t(
                                    'motor.claims.action.assignSurveyor',
                                    'Assign Surveyor'
                                )}
                            </button>
                        )}

                        {/* Approve Claim */}
                        {isUnderReview && (
                            <button
                                type="button"
                                onClick={handleApproveClaim}
                                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium
                                           bg-green-600 hover:bg-green-700 text-white
                                           dark:bg-green-500 dark:hover:bg-green-600
                                           transition-colors"
                            >
                                <CheckCircle className="w-4 h-4" />
                                {t(
                                    'motor.claims.action.approveClaim',
                                    'Approve Claim'
                                )}
                            </button>
                        )}

                        {/* Reject Claim */}
                        {(isUnderReview ||
                            claim.claimStatus === 'SURVEY_PENDING') && (
                            <button
                                type="button"
                                onClick={handleRejectClaim}
                                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium
                                           bg-red-600 hover:bg-red-700 text-white
                                           dark:bg-red-500 dark:hover:bg-red-600
                                           transition-colors"
                            >
                                <X className="w-4 h-4" />
                                {t(
                                    'motor.claims.action.rejectClaim',
                                    'Reject Claim'
                                )}
                            </button>
                        )}

                        {/* Close Claim */}
                        {isApprovedOrPaid && (
                            <button
                                type="button"
                                onClick={handleUpdateStatus}
                                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium
                                           bg-slate-600 hover:bg-slate-700 text-white
                                           dark:bg-slate-500 dark:hover:bg-slate-600
                                           transition-colors"
                            >
                                <FileSearch className="w-4 h-4" />
                                {t(
                                    'motor.claims.action.closeClaim',
                                    'Close Claim'
                                )}
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </ErrorBoundary>
    )
})
