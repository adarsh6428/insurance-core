/**
 * MotorEndorsementDetail
 * Detail view for a single motor endorsement — info + timeline tabs
 */
import React from 'react'
import { ArrowLeft, CheckCircle, XCircle, X } from 'lucide-react'
import { useNavigate, useParams } from 'react-router-dom'

import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { overridable } from '@/lib/overridable'
import { useTranslation } from '@/context/LanguageContext'
import { PATHS } from '@/routes/paths'

import {
    EndorsementInfoSection,
    EndorsementTimeline,
    EndorsementPreviewPanel,
    EndorsementStatusBadge,
} from './components'
import { useMotorEndorsement } from './hooks/useMotorEndorsement'
import type { EndorsementDetailTab } from './hooks/useMotorEndorsement'
import { ENDORSEMENT_TYPE_CONFIG } from './constants/endorsement.constants'

const TAB_ITEMS: { id: EndorsementDetailTab; label: string }[] = [
    { id: 'info', label: 'Endorsement Info' },
    { id: 'timeline', label: 'Timeline' },
]

export const MotorEndorsementDetail = overridable(
    'MotorEndorsementDetail',
    () => {
        const { t } = useTranslation()
        const navigate = useNavigate()
        const { endorsementId } = useParams<{ endorsementId: string }>()

        const {
            endorsementDetail,
            isLoadingDetail,
            activeTab,
            setActiveTab,
            handleApprove,
            handleReject,
        } = useMotorEndorsement(endorsementId)

        if (isLoadingDetail) {
            return (
                <div className="min-h-screen bg-gray-50 dark:bg-slate-900 flex items-center justify-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
                </div>
            )
        }

        if (!endorsementDetail) {
            return (
                <div className="min-h-screen bg-gray-50 dark:bg-slate-900 flex flex-col items-center justify-center gap-3">
                    <p className="text-slate-500 dark:text-slate-400 text-sm">
                        {t(
                            'motor.endorsement.notFound',
                            'Endorsement not found.'
                        )}
                    </p>
                    <button
                        type="button"
                        onClick={() =>
                            navigate(PATHS.PRODUCT.MOTOR_ENDORSEMENT_WORKSPACE)
                        }
                        className="text-sm text-primary-600 dark:text-primary-400 hover:underline"
                    >
                        {t(
                            'motor.endorsement.backToList',
                            'Back to endorsements'
                        )}
                    </button>
                </div>
            )
        }

        const isPendingOrReview =
            endorsementDetail.endorsementStatus === 'PENDING' ||
            endorsementDetail.endorsementStatus === 'IN_REVIEW'

        const isPending = endorsementDetail.endorsementStatus === 'PENDING'

        return (
            <ErrorBoundary label="Motor Endorsement Detail">
                <div className="min-h-screen bg-gray-50 dark:bg-slate-900 p-4 sm:p-6 lg:p-8">
                    {/* Back nav */}
                    <button
                        type="button"
                        onClick={() =>
                            navigate(PATHS.PRODUCT.MOTOR_ENDORSEMENT_WORKSPACE)
                        }
                        className="inline-flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 mb-5 transition-colors"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        {t(
                            'motor.endorsement.backToEndorsements',
                            'Back to Endorsements'
                        )}
                    </button>

                    {/* Header */}
                    <div className="mb-6">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                            <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100">
                                {endorsementDetail.endorsementNumber}
                            </h1>
                            <span className="text-slate-400 dark:text-slate-500">
                                ·
                            </span>
                            <span className="text-base font-medium text-slate-700 dark:text-slate-300">
                                {ENDORSEMENT_TYPE_CONFIG[
                                    endorsementDetail.endorsementType
                                ]?.label ?? endorsementDetail.endorsementType}
                            </span>
                            <span className="text-slate-400 dark:text-slate-500">
                                ·
                            </span>
                            <EndorsementStatusBadge
                                status={endorsementDetail.endorsementStatus}
                            />
                        </div>
                        {'policyNumber' in endorsementDetail && (
                            <p className="text-sm text-slate-500 dark:text-slate-400">
                                {
                                    (
                                        endorsementDetail as typeof endorsementDetail & {
                                            policyNumber: string
                                            registrationNumber: string
                                        }
                                    ).policyNumber
                                }{' '}
                                ·{' '}
                                {
                                    (
                                        endorsementDetail as typeof endorsementDetail & {
                                            policyNumber: string
                                            registrationNumber: string
                                        }
                                    ).registrationNumber
                                }
                            </p>
                        )}
                    </div>

                    {/* Tabs */}
                    <div className="flex border-b border-slate-200 dark:border-slate-700 mb-6 gap-1">
                        {TAB_ITEMS.map((tab) => (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setActiveTab(tab.id)}
                                className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
                                    activeTab === tab.id
                                        ? 'border-primary-500 text-primary-600 dark:text-primary-400'
                                        : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                                }`}
                            >
                                {t(
                                    `motor.endorsement.tab.${tab.id}`,
                                    tab.label
                                )}
                            </button>
                        ))}
                    </div>

                    {/* Tab content */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        <div className="lg:col-span-2">
                            {activeTab === 'info' && (
                                <EndorsementInfoSection
                                    endorsement={endorsementDetail}
                                />
                            )}
                            {activeTab === 'timeline' && (
                                <EndorsementTimeline
                                    events={endorsementDetail.timeline}
                                />
                            )}
                        </div>

                        <div className="space-y-4">
                            <EndorsementPreviewPanel
                                endorsementType={
                                    endorsementDetail.endorsementType
                                }
                                changesSummary={
                                    endorsementDetail.changesSummary
                                }
                                additionalPremium={
                                    endorsementDetail.additionalPremium
                                }
                                refundPremium={endorsementDetail.refundPremium}
                            />

                            {/* Action bar */}
                            {(isPendingOrReview || isPending) && (
                                <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4 space-y-2">
                                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">
                                        {t(
                                            'motor.endorsement.actions',
                                            'Actions'
                                        )}
                                    </p>
                                    {isPendingOrReview && (
                                        <>
                                            <button
                                                type="button"
                                                onClick={handleApprove}
                                                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg
                                                       bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-sm transition-colors"
                                            >
                                                <CheckCircle className="w-4 h-4" />
                                                {t(
                                                    'motor.endorsement.approve',
                                                    'Approve'
                                                )}
                                            </button>
                                            <button
                                                type="button"
                                                onClick={handleReject}
                                                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg
                                                       bg-red-600 hover:bg-red-700 text-white font-medium text-sm transition-colors"
                                            >
                                                <XCircle className="w-4 h-4" />
                                                {t(
                                                    'motor.endorsement.reject',
                                                    'Reject'
                                                )}
                                            </button>
                                        </>
                                    )}
                                    {isPending && (
                                        <button
                                            type="button"
                                            onClick={handleReject}
                                            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg
                                                   border border-red-300 dark:border-red-700
                                                   text-red-600 dark:text-red-400 font-medium text-sm hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                                        >
                                            <X className="w-4 h-4" />
                                            {t(
                                                'motor.endorsement.cancel',
                                                'Cancel Request'
                                            )}
                                        </button>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </ErrorBoundary>
        )
    }
)
